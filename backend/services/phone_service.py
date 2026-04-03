"""
phone_service.py – Real phone number fraud detection
Uses: local fraud DB + pattern analysis + phonenumbers library
"""
import json, re, os, phonenumbers
from phonenumbers import carrier, geocoder, timezone
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "data" / "fraud_db.json"

def _load_db():
    with open(DB_PATH) as f:
        return json.load(f)

def _normalize(number: str) -> str:
    """Strip spaces, dashes, +91, 0 prefixes → 10-digit for Indian numbers."""
    n = re.sub(r"[\s\-\(\)\.]", "", number)
    if n.startswith("+91"): n = n[3:]
    if n.startswith("91") and len(n) == 12: n = n[2:]
    if n.startswith("0") and len(n) == 11: n = n[1:]
    return n


def analyze_phone(raw_number: str) -> dict:
    db    = _load_db()
    norm  = _normalize(raw_number)
    flags = []
    score = 0

    # ── 1. Parse with phonenumbers library ───────────────────────────────────
    meta = {}
    try:
        parsed = phonenumbers.parse(raw_number if raw_number.startswith("+") else f"+91{norm}")
        valid  = phonenumbers.is_valid_number(parsed)
        possible = phonenumbers.is_possible_number(parsed)
        meta = {
            "country":       phonenumbers.region_code_for_number(parsed),
            "line_type":     str(phonenumbers.number_type(parsed)).split(".")[-1],
            "valid":         valid,
            "possible":      possible,
            "national":      phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.NATIONAL),
            "international": phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.INTERNATIONAL),
            "carrier":       carrier.name_for_number(parsed, "en") or None,
            "location":      geocoder.description_for_number(parsed, "en") or None,
            "time_zones":    list(timezone.time_zones_for_number(parsed)),
        }
        if not valid:
            flags.append("Number fails international validity check")
            score += 15
    except Exception:
        meta = {"valid": False, "country": "Unknown", "carrier": None, "location": None, "time_zones": []}
        flags.append("Could not parse number format")
        score += 10

    # ── 2. Direct DB lookup ───────────────────────────────────────────────────
    if norm in db["scam_numbers"] or raw_number in db["scam_numbers"]:
        flags.append("Number found in scam database (reported by users)")
        score += 60
        reports = db.get("reported_count", {}).get(norm, 1)
        flags.append(f"Reported {reports} time(s) for fraudulent activity")

    # ── 3. High-risk telecom prefix (TRAI DND violators) ────────────────────
    for prefix in db["high_risk_prefixes"]:
        if norm.startswith(prefix):
            flags.append(f"Number uses bulk/commercial prefix ({prefix}xx) — common in robocall scams")
            score += 25
            break

    # ── 4. Pattern analysis ───────────────────────────────────────────────────
    # Repeating digits pattern (e.g. 9999999999, 1234567890)
    if re.match(r"^(\d)\1{7,}$", norm):
        flags.append("Suspicious repeating digit pattern (e.g. 9999999999)")
        score += 30

    if norm == "".join(str(i) for i in range(int(norm[0]), int(norm[0])+10)):
        flags.append("Sequential digit pattern — likely fake/test number")
        score += 20

    # ── 5. International suspicious patterns ─────────────────────────────────
    if raw_number.startswith("+") and meta.get("country") not in ("IN", "US", "GB", "AU", "CA"):
        flags.append(f"International number from {meta.get('country','unknown')} — verify before trusting")
        score += 10

    # Premium rate / satellite numbers
    if meta.get("line_type") in ("PREMIUM_RATE", "UAN"):
        flags.append("Premium rate number — may incur unexpected charges")
        score += 35

    # ── 6. Length / format validation ────────────────────────────────────────
    if len(norm) not in (10, 11, 12):
        flags.append(f"Unusual number length ({len(norm)} digits)")
        score += 15

    # ── 7. VoIP detection ────────────────────────────────────────────────────
    if meta.get("line_type") == "VOIP":
        flags.append("VoIP number — cannot verify physical location, common in international scams")
        score += 20

    score = min(score, 100)
    risk  = "HIGH" if score >= 65 else "MEDIUM" if score >= 35 else "LOW"

    safe_tips = {
        "HIGH":   ["Do not call back this number", "Block and report via TRAI DND app or NCCRP portal", "Do not share any personal/financial information"],
        "MEDIUM": ["Exercise caution before engaging", "Do not share OTP or bank details", "Verify through official channels if needed"],
        "LOW":    ["Number appears safe based on available data", "Always verify caller identity for financial transactions"],
    }

    return {
        "input":       raw_number,
        "normalized":  norm,
        "type":        "phone",
        "risk_score":  score,
        "risk_level":  risk,
        "flags":       flags if flags else ["No suspicious patterns detected"],
        "metadata":    meta,
        "safe_tips":   safe_tips[risk],
        "report_url":  "https://sancharsaathi.gov.in/sfc/Home/sfc-complaint-register.jsp",
    }
