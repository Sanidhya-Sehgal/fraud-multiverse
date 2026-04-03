"""
upi_service.py – UPI ID fraud detection
"""
import json, re
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "data" / "fraud_db.json"

LEGITIMATE_HANDLES = {
    "@ybl": "PhonePe", "@ibl": "PhonePe", "@axl": "PhonePe",
    "@paytm": "Paytm", "@ptyes": "Paytm", "@pthdfc": "Paytm",
    "@oksbi": "Google Pay", "@okaxis": "Google Pay", "@okicici": "Google Pay", "@okhdfcbank": "Google Pay",
    "@upi": "BHIM UPI", "@bhim": "BHIM",
    "@sbi": "SBI", "@sbiepay": "SBI",
    "@hdfcbank": "HDFC", "@hdfc": "HDFC",
    "@icici": "ICICI", "@icicibank": "ICICI",
    "@axisbank": "Axis Bank", "@axis": "Axis Bank",
    "@kotak": "Kotak", "@kmbl": "Kotak",
    "@pnb": "PNB", "@punb0": "PNB",
    "@aubank": "AU Bank", "@aubl": "AU Bank",
    "@rbl": "RBL Bank",
    "@freecharge": "Freecharge", "@fc": "Freecharge",
    "@apl": "Amazon Pay", "@amazonpay": "Amazon Pay",
    "@airtel": "Airtel Money", "@airtelpaymentsbank": "Airtel",
    "@jio": "JioMoney",
    "@indus": "IndusInd",
    "@idbi": "IDBI",
    "@cub": "City Union Bank",
    "@dbs": "DBS",
    "@yesbankltd": "Yes Bank", "@yesbank": "Yes Bank",
}

SCAM_INDICATORS = [
    "lottery", "prize", "winner", "reward", "lucky",
    "earn", "income", "casback", "cashbak",
    "kyc", "verify", "update", "helpdesk", "support",
    "refund", "relief", "covid", "pm", "govt",
    "free", "gift", "bonus",
]


def analyze_upi(upi_id: str) -> dict:
    upi = upi_id.strip().lower()
    flags = []
    score = 0

    db = {}
    with open(DB_PATH) as f:
        db = json.load(f)

    # ── Format validation ──────────────────────────────────────────────────────
    if not re.match(r"^[\w.\-]+@[\w]+$", upi):
        return {
            "input": upi_id, "type": "upi",
            "risk_score": 0, "risk_level": "INVALID",
            "flags": ["Not a valid UPI ID format (expected: name@handle)"],
            "metadata": {}, "safe_tips": [],
        }

    local, handle = upi.rsplit("@", 1)
    full_handle = f"@{handle}"

    # ── DB lookup ─────────────────────────────────────────────────────────────
    if upi in db.get("scam_upi", []):
        flags.append("UPI ID found in fraud database — reported by users")
        score += 70

    # ── Handle legitimacy ─────────────────────────────────────────────────────
    bank_name = None
    for lh, bank in LEGITIMATE_HANDLES.items():
        if full_handle == lh or handle == lh.lstrip("@"):
            bank_name = bank
            break

    if bank_name:
        flags.append(f"Handle @{handle} belongs to: {bank_name} (legitimate PSP)")
    else:
        flags.append(f"Handle @{handle} is not from a recognized payment service provider")
        score += 20

    # ── Local part scam keywords ───────────────────────────────────────────────
    for kw in SCAM_INDICATORS:
        if kw in local:
            flags.append(f"Username contains suspicious keyword: '{kw}'")
            score += 25
            break

    # ── Impersonation check ────────────────────────────────────────────────────
    for org in ["sbi", "hdfc", "rbi", "uidai", "paytm", "phonepe", "google", "amazon", "pm", "govt", "gov"]:
        if org in local and not bank_name:
            flags.append(f"UPI username impersonates '{org.upper()}' on unofficial handle")
            score += 35
            break

    # ── Random string pattern ──────────────────────────────────────────────────
    if re.match(r"^[a-z]{1,3}\d{8,}$", local):
        flags.append("Username pattern looks auto-generated (possible throwaway ID)")
        score += 15

    score = min(score, 100)
    risk  = "HIGH" if score >= 60 else "MEDIUM" if score >= 25 else "LOW"

    return {
        "input":      upi_id,
        "type":       "upi",
        "risk_score": score,
        "risk_level": risk,
        "flags":      flags if flags else ["No suspicious patterns detected"],
        "metadata":   {"local": local, "handle": handle, "bank": bank_name},
        "safe_tips": {
            "HIGH":   ["Do NOT send money to this UPI ID", "Report at cybercrime.gov.in"],
            "MEDIUM": ["Verify this UPI ID with the person via another channel before sending money"],
            "LOW":    ["Always double-check UPI ID before confirming payment"],
        }.get(risk, []),
        "report_url": "https://cybercrime.gov.in",
    }
