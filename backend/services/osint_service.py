"""External OSINT provider integrations used by the automation pipeline."""

from __future__ import annotations

import asyncio
import os
import re
from typing import Any
from urllib.parse import quote

import httpx

from .input_classifier import normalize_username


HTTP_TIMEOUT = float(os.getenv("OSINT_TIMEOUT", "8"))

SHERLOCK_TARGETS = [
    {"name": "GitHub", "url": "https://github.com/{username}", "not_found": ["Not Found"]},
    {"name": "Reddit", "url": "https://www.reddit.com/user/{username}", "not_found": ["Sorry, nobody on Reddit goes by that name"]},
    {"name": "Instagram", "url": "https://www.instagram.com/{username}/", "not_found": ["Sorry, this page isn't available"]},
    {"name": "X", "url": "https://x.com/{username}", "not_found": ["This account doesn't exist", "Hmm...this page doesn't exist"]},
    {"name": "TikTok", "url": "https://www.tiktok.com/@{username}", "not_found": ["Couldn't find this account"]},
]


def _telegram_official_configured() -> bool:
    return bool(
        os.getenv("TELEGRAM_API_ID", "").strip()
        and os.getenv("TELEGRAM_API_HASH", "").strip()
    )


async def _lookup_telegram_username_official(username: str) -> dict[str, Any]:
    try:
        from telethon import TelegramClient
        from telethon.errors import UsernameNotOccupiedError, UsernameInvalidError
    except Exception as exc:
        return {
            "provider": "telegram-official",
            "ok": False,
            "reason": f"telethon unavailable: {exc}",
        }

    api_id = int(os.getenv("TELEGRAM_API_ID", "0"))
    api_hash = os.getenv("TELEGRAM_API_HASH", "").strip()
    session_name = os.getenv("TELEGRAM_SESSION_NAME", "telegram_lookup").strip() or "telegram_lookup"
    clean = normalize_username(username)

    try:
        async with TelegramClient(session_name, api_id, api_hash) as client:
            await client.connect()
            if not await client.is_user_authorized():
                return {
                    "provider": "telegram-official",
                    "ok": False,
                    "reason": (
                        "Telegram session is not authorized. "
                        "Run a one-time login to create the local session file."
                    ),
                    "session_name": session_name,
                }

            entity = await client.get_entity(clean)
            return {
                "provider": "telegram-official",
                "ok": True,
                "username": clean,
                "exists": True,
                "session_name": session_name,
                "entity_type": entity.__class__.__name__,
                "id": getattr(entity, "id", None),
                "access_hash": getattr(entity, "access_hash", None),
            }
    except (UsernameInvalidError, UsernameNotOccupiedError):
        return {
            "provider": "telegram-official",
            "ok": True,
            "username": clean,
            "exists": False,
            "session_name": session_name,
        }
    except Exception as exc:
        return {
            "provider": "telegram-official",
            "ok": False,
            "error": str(exc),
            "session_name": session_name,
        }


async def _get_json(url: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, follow_redirects=True) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return {"ok": True, "status_code": response.status_code, "data": response.json()}
    except Exception as exc:
        return {"ok": False, "error": str(exc)}


async def _get_text(url: str) -> dict[str, Any]:
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, follow_redirects=True) as client:
            response = await client.get(url)
            return {
                "ok": True,
                "status_code": response.status_code,
                "text": response.text[:4000],
            }
    except Exception as exc:
        return {"ok": False, "error": str(exc)}


async def lookup_phone(phone: str) -> dict[str, Any]:
    key = os.getenv("VERIPHONE_API_KEY", "").strip()
    if not key:
        return {
            "provider": "veriphone",
            "ok": False,
            "reason": "VERIPHONE_API_KEY not configured",
        }

    payload = await _get_json(
        "https://api.veriphone.io/v2/verify",
        params={"phone": phone, "key": key},
    )
    payload["provider"] = "veriphone"
    return payload


async def lookup_email(email: str) -> dict[str, Any]:
    payload = await _get_json("https://api.eva.pingutil.com/email", params={"email": email})
    payload["provider"] = "pingutil"
    return payload


async def lookup_domain(domain: str) -> dict[str, Any]:
    payload = await _get_json(f"https://rdap.org/domain/{quote(domain)}")
    payload["provider"] = "rdap.org"
    return payload


async def lookup_ip(ip_value: str) -> dict[str, Any]:
    payload = await _get_json(f"https://ipapi.co/{quote(ip_value)}/json/")
    payload["provider"] = "ipapi.co"
    return payload


def _normalize_phone_query(phone: str) -> tuple[str, str]:
    raw = phone.strip()
    digits = re.sub(r"[^\d]", "", raw)
    if digits.startswith("0") and len(digits) == 11:
        digits = digits[1:]
    e164 = f"+{digits}" if digits else raw
    return digits, e164


def _extract_telegram_hits(payload: Any) -> tuple[bool, int, list[Any]]:
    # Common schemas: {results:[...]}, {data:[...]}, {hits:[...]}, {count:n}, {found:true}
    if isinstance(payload, list):
        return (len(payload) > 0, len(payload), payload)

    if not isinstance(payload, dict):
        return (False, 0, [])

    for key in ("results", "data", "hits", "matches"):
        value = payload.get(key)
        if isinstance(value, list):
            return (len(value) > 0, len(value), value)

    if isinstance(payload.get("found"), bool):
        count = int(payload.get("count", 1 if payload["found"] else 0))
        return (payload["found"], count, payload.get("results", []))

    if isinstance(payload.get("count"), int):
        count = int(payload["count"])
        return (count > 0, count, payload.get("results", []))

    return (False, 0, [])


async def search_telegram_by_phone(phone: str) -> dict[str, Any]:
    # endpoint = os.getenv("TELEGRAM_PHONE_LOOKUP_URL", "").strip()
    token = os.getenv("TELEGRAM_PHONE_LOOKUP_TOKEN", "").strip()
    digits, e164 = _normalize_phone_query(phone)

    # if not endpoint:
    #     return {
    #         "provider": "telegram-phone-search",
    #         "ok": False,
    #         "reason": "TELEGRAM_PHONE_LOOKUP_URL not configured",
    #         "normalized_phone": digits,
    #         "e164_phone": e164,
    #     }

    headers = {"Authorization": f"Bearer {token}"} if token else None
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, follow_redirects=True, headers=headers) as client:
            response = await client.get(
                endpoint,
                params={
                    "phone": phone,
                    "normalized_phone": digits,
                    "e164": e164,
                },
            )
            response.raise_for_status()
            payload = response.json()
            found, hits, results = _extract_telegram_hits(payload)
            return {
                "provider": "telegram-phone-search",
                "ok": True,
                "status_code": response.status_code,
                "normalized_phone": digits,
                "e164_phone": e164,
                "found": found,
                "hits": hits,
                "results": results,
                "data": payload,
            }
    except Exception as exc:
        return {
            "provider": "telegram-phone-search",
            "ok": False,
            "normalized_phone": digits,
            "e164_phone": e164,
            "error": str(exc),
        }


async def lookup_telegram_username(username: str) -> dict[str, Any]:
    clean = normalize_username(username)
    if _telegram_official_configured():
        return await _lookup_telegram_username_official(clean)

    result = await _get_text(f"https://t.me/{quote(clean)}")
    if not result.get("ok"):
        return {
            "provider": "telegram-public",
            "ok": False,
            "error": result.get("error", "request failed"),
        }

    text = result.get("text", "")
    exists = result.get("status_code") == 200 and "If you have Telegram" not in text
    return {
        "provider": "telegram-public",
        "ok": True,
        "status_code": result.get("status_code"),
        "exists": exists,
    }


async def lookup_username_sherlock_style(username: str) -> dict[str, Any]:
    clean = normalize_username(username)

    async def check_target(target: dict[str, Any]) -> dict[str, Any]:
        url = target["url"].format(username=quote(clean))
        response = await _get_text(url)
        if not response.get("ok"):
            return {
                "platform": target["name"],
                "url": url,
                "found": False,
                "error": response.get("error", "request failed"),
            }

        text = response.get("text", "")
        status = response.get("status_code", 0)
        not_found_hits = any(marker.lower() in text.lower() for marker in target.get("not_found", []))
        found = status == 200 and not not_found_hits
        return {
            "platform": target["name"],
            "url": url,
            "status_code": status,
            "found": found,
        }

    checks = await asyncio.gather(*(check_target(t) for t in SHERLOCK_TARGETS))
    found_on = [c["platform"] for c in checks if c.get("found")]
    return {
        "provider": "sherlock-style",
        "ok": True,
        "username": clean,
        "found_on": found_on,
        "results": checks,
    }
