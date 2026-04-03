"""
message_service.py – ML-powered scam message detection
Uses: trained TF-IDF + Logistic Regression + rule-based boosters
"""
import pickle, re
from pathlib import Path

MODEL_PATH = Path(__file__).parent.parent / "ml" / "scam_classifier.pkl"

# ── Rule-based signal patterns ────────────────────────────────────────────────
SCAM_SIGNALS = [
    # Urgency + action
    (r"\b(urgent|immediately|right now|within \d+ hours?|last chance|expires? today)\b", "urgency pressure tactic", 15),
    # Money claims
    (r"\b(won|winner|prize|lottery|lucky draw|jackpot|cash prize|reward)\b", "prize/lottery claim", 20),
    # Free money
    (r"\b(free\s*(money|cash|gift|recharge|data)|earn\s*(daily|fast|easy|guaranteed))\b", "unrealistic free offer", 18),
    # OTP phishing
    (r"\b(share (your )?otp|send otp|otp.*agent|verify.*otp|enter otp.*website)\b", "OTP phishing", 25),
    # KYC scam
    (r"\b(kyc.*(expire|update|complete|pending)|complete.*kyc|update.*kyc)\b", "KYC scam pattern", 22),
    # Account threat
    (r"\b(account.*(block|suspend|deactivat|terminat)|bank.*(suspend|block))\b", "account suspension threat", 18),
    # Link with urgency
    (r"(bit\.ly|tinyurl|t\.co|rb\.gy|is\.gd|cutt\.ly|short\.io)/\S+", "shortened URL (common in phishing)", 15),
    # Payment for prize
    (r"\b(pay|send|deposit|transfer).{0,20}(fee|charge|amount|rs|₹).{0,20}(claim|receive|get|prize)\b", "pay-to-claim scam", 30),
    # Suspicious domains
    (r"\.(xyz|tk|ml|ga|cf|gq|top|click|loan|win)\b", "high-risk domain extension", 20),
    # Fake government
    (r"\b(pm (scheme|modi|relief)|government (scheme|fund|grant)|rbi (mandate|order|notice))\b", "fake government scheme", 22),
    # Investment scam
    (r"\b(guaranteed (returns?|profit)|risk.?free investment|double your money|crypto.*earn)\b", "investment scam", 25),
    # Job scam
    (r"\b(work from home.{0,30}(earn|rs|lakh)|registration fee.{0,20}job|no experience.{0,20}earn)\b", "job scam pattern", 20),
    # Loan scam
    (r"\b(instant loan|loan approved.{0,20}(no doc|without|0%)|(processing|advance) fee.{0,20}loan)\b", "loan scam pattern", 22),
]

SAFE_SIGNALS = [
    (r"\bdo not share (this |your )?(otp|pin|password)\b", "legitimate OTP warning", -15),
    (r"\b(xxxx\d{4}|\d{4}xx)\b", "masked account number (bank format)", -10),
    (r"\b(credited|debited).{0,30}(account|balance)\b", "transaction notification format", -10),
    (r"\b(your (order|booking|reservation|appointment|ticket) (is |has been )?(confirmed|booked|scheduled))\b", "service confirmation", -12),
    (r"\btracking (number|id|code)\b", "delivery tracking", -8),
    (r"\b(emi|sip|premium).{0,20}(due|debited|credited)\b", "financial service notification", -8),
]

SCAM_CATEGORIES = {
    r"(kyc|aadhar|aadhaar|uidai|pan card)": "KYC / Identity Scam",
    r"(otp|one.?time.?password|verification code)": "OTP Phishing",
    r"(lottery|lucky draw|prize|jackpot|winner)": "Lottery / Prize Scam",
    r"(loan|emi|credit|lend)": "Loan Scam",
    r"(job|work from home|earn|salary|hiring)": "Job / Income Scam",
    r"(invest|trading|bitcoin|crypto|stock|returns?)": "Investment Scam",
    r"(delivery|parcel|courier|package|customs)": "Delivery Scam",
    r"(income tax|it refund|tax return)": "Tax Refund Scam",
    r"(electricity|connection|bill|disconnect)": "Utility Scam",
    r"(bank|account|suspend|block|upi)": "Banking / UPI Scam",
}


def _load_model():
    with open(MODEL_PATH, "rb") as f:
        return pickle.load(f)


def analyze_message(text: str) -> dict:
    model    = _load_model()
    text_low = text.lower()
    flags    = []
    score    = 0

    # ── ML model probability ──────────────────────────────────────────────────
    ml_prob  = model.predict_proba([text])[0][1]
    ml_score = int(ml_prob * 70)   # ML contributes up to 70 points
    score   += ml_score

    if ml_prob > 0.65:
        flags.append(f"ML model confidence: {ml_prob:.0%} scam probability")

    # ── Rule-based signals (additive) ─────────────────────────────────────────
    matched_rules = []
    for pattern, label, pts in SCAM_SIGNALS:
        if re.search(pattern, text_low, re.I):
            matched_rules.append((label, pts))
            score += pts
            flags.append(f"Pattern detected: {label}")

    for pattern, label, pts in SAFE_SIGNALS:
        if re.search(pattern, text_low, re.I):
            score += pts    # pts is negative for safe signals

    # ── Detect scam category ──────────────────────────────────────────────────
    category = "General Fraud"
    for pattern, cat in SCAM_CATEGORIES.items():
        if re.search(pattern, text_low, re.I):
            category = cat
            break

    # ── URL extraction ────────────────────────────────────────────────────────
    urls = re.findall(r"https?://\S+|www\.\S+|[a-z0-9\-]+\.(com|in|net|org|xyz|tk|ml|ga|cf)\S*", text_low)
    if urls:
        flags.append(f"Contains URL(s): {', '.join(urls[:3])}")

    # ── Phone number in message ───────────────────────────────────────────────
    phones = re.findall(r"\b[6-9]\d{9}\b", text)
    if phones:
        flags.append(f"Contains phone number(s): {', '.join(phones[:2])} — verify before calling")

    # ── Final score cap + risk ────────────────────────────────────────────────
    score = max(0, min(score, 100))
    risk  = "HIGH" if score >= 60 else "MEDIUM" if score >= 30 else "LOW"

    safe_actions = {
        "HIGH":   [
            "Do NOT click any links in this message",
            "Do NOT call back numbers mentioned in this message",
            "Block and report the sender immediately",
            "Forward to 1909 (TRAI DND) or report at cybercrime.gov.in",
        ],
        "MEDIUM": [
            "Be cautious — some patterns match known scam templates",
            "Verify through official channels before taking action",
            "Never share OTP, passwords, or bank details based on SMS/WhatsApp",
        ],
        "LOW":    [
            "Message appears safe based on pattern analysis",
            "Always verify unexpected requests through official contact",
        ],
    }

    return {
        "input":         text[:200] + ("..." if len(text) > 200 else ""),
        "type":          "message",
        "risk_score":    score,
        "risk_level":    risk,
        "scam_category": category if score >= 30 else "Not detected",
        "ml_confidence": round(ml_prob, 3),
        "flags":         flags if flags else ["No scam patterns detected"],
        "urls_found":    urls[:5],
        "phones_found":  phones[:3],
        "safe_actions":  safe_actions[risk],
        "report_url":    "https://cybercrime.gov.in",
    }
