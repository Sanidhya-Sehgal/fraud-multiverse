"""Automated analysis orchestrator (regex router + OSINT APIs + graph persistence)."""

from __future__ import annotations

from typing import Any

from .email_service import analyze_email
from .graph_service import tigergraph_client
from .input_classifier import detect_type, extract_domain, normalize_username
from .osint_service import (
    lookup_domain,
    lookup_email,
    lookup_ip,
    lookup_phone,
    lookup_telegram_username,
    lookup_username_sherlock_style,
    search_telegram_by_phone,
)
from .phone_service import analyze_phone
from .upi_service import analyze_upi
from .message_service import analyze_message


def _clamp(score: int) -> int:
    return max(0, min(score, 100))


def _risk_label(score: int) -> str:
    if score >= 60:
        return "HIGH"
    if score >= 30:
        return "MEDIUM"
    return "LOW"


def _merge_base_with_external(base: dict[str, Any], additions: list[str], delta: int, metadata: dict[str, Any]) -> dict[str, Any]:
    merged = dict(base)
    merged["risk_score"] = _clamp(int(base.get("risk_score", 0)) + delta)
    merged["risk_level"] = _risk_label(merged["risk_score"])
    merged["flags"] = list(base.get("flags", [])) + additions
    merged["metadata"] = {**base.get("metadata", {}), **metadata}
    return merged


async def _analyze_domain(domain_like: str) -> tuple[dict[str, Any], dict[str, Any]]:
    domain = extract_domain(domain_like)
    rdap = await lookup_domain(domain)

    score = 5
    flags = []
    metadata: dict[str, Any] = {"domain": domain}

    if not rdap.get("ok"):
        flags.append("Domain OSINT API unavailable")
    else:
        data = rdap.get("data", {})
        status = data.get("status", [])
        if status:
            metadata["rdap_status"] = ",".join(status[:2])

        nameservers = data.get("nameservers", [])
        metadata["nameserver_count"] = len(nameservers)

        if not nameservers:
            flags.append("Domain has no nameservers in RDAP response")
            score += 20

        events = data.get("events", [])
        if not events:
            flags.append("Domain registration events missing")
            score += 12

    result = {
        "input": domain,
        "type": "domain",
        "risk_score": _clamp(score),
        "risk_level": _risk_label(score),
        "flags": flags if flags else ["No immediate red flags from domain OSINT"],
        "metadata": metadata,
        "safe_tips": [
            "Use only official domains for financial workflows",
            "If a domain asks for OTP or payment urgently, verify via official channels",
        ],
        "report_url": "https://cybercrime.gov.in",
    }
    return result, {"domain_rdap": rdap}


async def _analyze_ip(ip_value: str) -> tuple[dict[str, Any], dict[str, Any]]:
    details = await lookup_ip(ip_value)
    score = 5
    flags = []
    metadata: dict[str, Any] = {"ip": ip_value}

    if not details.get("ok"):
        flags.append("IP intelligence API unavailable")
    else:
        data = details.get("data", {})
        metadata.update(
            {
                "ip_type": data.get("version"),
                "country": data.get("country_name"),
                "region": data.get("region"),
                "asn": data.get("asn"),
                "org": data.get("org"),
            }
        )

        if data.get("bogon"):
            flags.append("Bogon/non-routable IP address")
            score += 35

        if data.get("proxy"):
            flags.append("Proxy/VPN-like routing detected")
            score += 25

        if data.get("reserved"):
            flags.append("Reserved IP range")
            score += 20

    result = {
        "input": ip_value,
        "type": "ip",
        "risk_score": _clamp(score),
        "risk_level": _risk_label(score),
        "flags": flags if flags else ["No immediate red flags from IP lookup"],
        "metadata": metadata,
        "safe_tips": [
            "Treat unknown IPs cautiously before trusting linked services",
            "Use reputation and ASN checks for repeated suspicious traffic",
        ],
        "report_url": "https://cybercrime.gov.in",
    }
    return result, {"ip_lookup": details}


async def _analyze_username(username: str, telegram_mode: bool = False) -> tuple[dict[str, Any], dict[str, Any]]:
    clean = normalize_username(username)
    sherlock = await lookup_username_sherlock_style(clean)
    tg = await lookup_telegram_username(clean)

    found_on = sherlock.get("found_on", [])
    score = 8
    flags = []
    metadata = {
        "username": clean,
        "platform_hits": len(found_on),
        "found_on": ", ".join(found_on[:5]) if found_on else "none",
        "telegram_exists": tg.get("exists") if tg.get("ok") else None,
    }

    if len(found_on) >= 4:
        flags.append("Username appears across many social platforms (high impersonation risk)")
        score += 20
    elif len(found_on) == 0:
        flags.append("No public profile detected in the monitored platforms")

    if tg.get("ok") and tg.get("exists"):
        flags.append("Telegram handle appears publicly reachable")
        score += 15 if telegram_mode else 8

    if not tg.get("ok"):
        flags.append("Telegram lookup could not be completed")

    if clean.endswith("support") or "helpdesk" in clean:
        flags.append("Username resembles a support impersonation pattern")
        score += 20

    result = {
        "input": f"@{clean}",
        "type": "telegram" if telegram_mode else "username",
        "risk_score": _clamp(score),
        "risk_level": _risk_label(score),
        "flags": flags if flags else ["No suspicious username patterns detected"],
        "metadata": metadata,
        "safe_tips": [
            "Do not trust identity by username alone",
            "Cross-check account age and independent contact channels",
        ],
        "report_url": "https://cybercrime.gov.in",
    }
    return result, {"username_scan": sherlock, "telegram_lookup": tg}


async def run_automated_analysis(query: str, requested_type: str | None = None) -> dict[str, Any]:
    kind = requested_type or detect_type(query)
    q = query.strip()

    external_sources: dict[str, Any] = {}

    if kind == "phone":
        base = analyze_phone(q)
        phone_osint, tg_phone = await lookup_phone(q), await search_telegram_by_phone(q)
        external_sources = {"phone_osint": phone_osint, "telegram_phone": tg_phone}

        flags = []
        delta = 0
        meta = {"osint_provider": phone_osint.get("provider")}

        if phone_osint.get("ok"):
            data = phone_osint.get("data", {})
            if not data.get("phone_valid", True):
                flags.append("External API marks this phone as invalid")
                delta += 15
            if data.get("phone_type"):
                meta["phone_type"] = data.get("phone_type")
            if data.get("carrier"):
                meta["carrier"] = data.get("carrier")
            if data.get("phone_region"):
                meta["phone_region"] = data.get("phone_region")
            if data.get("country"):
                meta["country_name"] = data.get("country")
            if data.get("location"):
                meta["location"] = data.get("location")
            if data.get("timezone"):
                meta["timezone"] = data.get("timezone")
        else:
            flags.append("Phone OSINT provider unavailable")

        if tg_phone.get("ok"):
            found = bool(tg_phone.get("found"))
            hits = int(tg_phone.get("hits", 0))
            if not hits:
                results = tg_phone.get("results", [])
                hits = len(results) if isinstance(results, list) else 0
                found = found or hits > 0

            if found:
                flags.append("Phone appeared in Telegram lookup results")
                delta += 20
                meta["telegram_hits"] = hits

        result = _merge_base_with_external(base, flags, delta, meta)

    elif kind == "email":
        base = analyze_email(q)
        email_osint = await lookup_email(q)
        domain_result, domain_sources = await _analyze_domain(extract_domain(q))
        external_sources = {"email_osint": email_osint, **domain_sources}

        flags = []
        delta = domain_result.get("risk_score", 0) // 4
        metadata = {}

        if email_osint.get("ok"):
            d = email_osint.get("data", {}).get("data", {})
            metadata["deliverable"] = d.get("deliverable")
            metadata["disposable"] = d.get("disposable")
            metadata["mx_records"] = d.get("mx_records")
            if d.get("disposable"):
                flags.append("Email uses a disposable mailbox")
                delta += 25
            if d.get("deliverable") is False:
                flags.append("Email marked undeliverable by external validator")
                delta += 12
        else:
            flags.append("Email verification API unavailable")

        result = _merge_base_with_external(base, flags, delta, metadata)

    elif kind == "domain":
        result, external_sources = await _analyze_domain(q)

    elif kind == "ip":
        result, external_sources = await _analyze_ip(q)

    elif kind == "username":
        result, external_sources = await _analyze_username(q, telegram_mode=False)

    elif kind == "telegram":
        result, external_sources = await _analyze_username(q, telegram_mode=True)

    elif kind == "upi":
        result = analyze_upi(q)

    else:
        result = analyze_message(q)

    graph_status = await tigergraph_client.write_event(q, kind, result)
    result["detected_type"] = kind
    result["automation"] = {
        "agent": "regex-osint-graph-agent",
        "provider_count": len(external_sources),
        "graph_stored": graph_status.get("stored", False),
    }
    result["graph_write"] = graph_status
    if external_sources:
        result["external_sources"] = external_sources

    return result
