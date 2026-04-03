"""Regex-first entity classification for automated analysis routing."""

from __future__ import annotations

import ipaddress
import re


EMAIL_RE = re.compile(r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$")
UPI_RE = re.compile(r"^[\w.\-]+@[a-zA-Z]{2,}$")
DOMAIN_RE = re.compile(
    r"^(?:https?://)?(?:www\.)?([a-zA-Z0-9](?:[a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+)$"
)
USERNAME_RE = re.compile(r"^@?[a-zA-Z0-9_](?:[a-zA-Z0-9_.\-]{2,31})$")


def _normalize_phone(value: str) -> str:
    digits = re.sub(r"[^\d]", "", value)
    if digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    if digits.startswith("0") and len(digits) == 11:
        digits = digits[1:]
    return digits


def detect_type(query: str) -> str:
    q = query.strip()
    q_low = q.lower()

    if EMAIL_RE.match(q):
        return "email"

    if UPI_RE.match(q_low) and not EMAIL_RE.match(q):
        return "upi"

    try:
        ipaddress.ip_address(q)
        return "ip"
    except ValueError:
        pass

    digits = _normalize_phone(q)
    if digits.isdigit() and 7 <= len(digits) <= 15:
        return "phone"

    domain_match = DOMAIN_RE.match(q_low)
    if domain_match:
        return "domain"

    if USERNAME_RE.match(q):
        if q_low.startswith("@") or "telegram" in q_low:
            return "telegram"
        return "username"

    return "message"


def extract_domain(value: str) -> str:
    q = value.strip().lower()
    if "@" in q and EMAIL_RE.match(q):
        return q.rsplit("@", 1)[1]

    match = DOMAIN_RE.match(q)
    if match:
        return match.group(1).lower()

    return q


def normalize_username(value: str) -> str:
    return value.strip().lstrip("@").lower()
