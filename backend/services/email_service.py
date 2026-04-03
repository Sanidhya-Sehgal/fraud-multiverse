"""
email_service.py – Real email fraud / phishing detection
Uses: local scam DB + domain heuristics + pattern scoring
"""
import json, re
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "data" / "fraud_db.json"

# Trusted legitimate domains (will NOT be flagged)
TRUSTED_DOMAINS = {
    # Banks
    "sbi.co.in","hdfcbank.com","icicibank.com","axisbank.com","kotak.com",
    "pnb.co.in","canarabank.in","bankofbaroda.in","unionbankofindia.co.in",
    # Government
    "gov.in","nic.in","uidai.gov.in","incometax.gov.in","epfindia.gov.in",
    "rbi.org.in","sebi.gov.in","trai.gov.in","india.gov.in","mca.gov.in",
    # Fintech (legit)
    "paytm.com","phonepe.com","googlepay.com","bhimupi.org.in",
    "razorpay.com","instamojo.com","cashfree.com",
    # Big tech
    "google.com","gmail.com","microsoft.com","apple.com","amazon.com",
    "flipkart.com","myntra.com","meesho.com","nykaa.com",
    "airtel.in","jio.com","vodafone.in","bsnl.co.in",
    # Courier
    "delhivery.com","bluedart.com","dtdc.com","fedex.com","dhl.com",
    "indiapost.gov.in","ecomexpress.in",
}

# Suspicious TLDs used heavily in phishing
SUSPICIOUS_TLDS = {".xyz",".tk",".ml",".ga",".cf",".gq",".top",".click",
                   ".loan",".work",".win",".download",".stream",".trade"}

# Keywords that legitimate orgs NEVER use in email usernames
ALARM_KEYWORDS_LOCAL = [
    "lottery","prize","winner","reward","lucky","claim","free-gift",
    "pm-relief","covid-fund","disaster-fund","helpdesk-verify",
    "kyc-update","otp-verify","account-blocked","urgent-action",
]

# Keywords in domain that mimic real orgs (typosquatting/spoofing)
SPOOF_PATTERNS = [
    (r"sbi.?bank|sbi.?secure|sbi.?alert", "SBI Bank impersonation"),
    (r"hdfc.?secure|hdfc.?alert|hdfc.?kyc", "HDFC Bank impersonation"),
    (r"paytm.?kyc|paytm.?alert|paytm.?secure", "Paytm impersonation"),
    (r"rbi.?india|rbi.?official|rbi.?bank", "RBI impersonation"),
    (r"uidai.?update|aadhar.?update|aadhaar.?verify", "UIDAI/Aadhaar impersonation"),
    (r"incometax.?refund|it.?dept.?india", "Income Tax Dept impersonation"),
    (r"amazon.?offer|amazon.?reward|amazon.?india.?help", "Amazon impersonation"),
    (r"google.?prize|google.?winner|google.?reward", "Google impersonation"),
    (r"phonepe.?help|phonepe.?kyc|phonepe.?alert", "PhonePe impersonation"),
    (r"gov.?india|india.?gov(?!\.in)", "Government impersonation"),
]


def _load_db():
    with open(DB_PATH) as f:
        return json.load(f)


def analyze_email(email: str) -> dict:
    db    = _load_db()
    email = email.strip().lower()
    flags = []
    score = 0

    # Basic format check
    pattern = r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$"
    if not re.match(pattern, email):
        return {
            "input": email, "type": "email",
            "risk_score": 0, "risk_level": "INVALID",
            "flags": ["Not a valid email format"],
            "metadata": {}, "safe_tips": ["Check the email address format"],
        }

    local, domain = email.rsplit("@", 1)

    # ── 1. Direct DB match ────────────────────────────────────────────────────
    if email in db["scam_emails"]:
        flags.append("Email found in fraud/phishing database")
        score += 70

    if domain in db["scam_domains"]:
        flags.append("Domain found in known phishing site list")
        score += 65

    # ── 2. Trusted domain — fast exit ────────────────────────────────────────
    if domain in TRUSTED_DOMAINS:
        # Could still be spoofed if it's not actually from them, but address itself is clean
        return {
            "input":      email,
            "type":       "email",
            "risk_score": 5,
            "risk_level": "LOW",
            "flags":      ["Domain belongs to a verified, trusted organization"],
            "metadata":   {"domain": domain, "trusted": True},
            "safe_tips":  [
                "Domain is trusted, but verify sender identity for financial requests",
                "Legitimate orgs never ask for OTP or passwords via email",
            ],
        }

    # ── 3. Suspicious TLD ────────────────────────────────────────────────────
    for tld in SUSPICIOUS_TLDS:
        if domain.endswith(tld):
            flags.append(f"Domain uses high-risk TLD '{tld}' — commonly used for phishing/scam sites")
            score += 40
            break

    # ── 4. Org spoofing / typosquatting ──────────────────────────────────────
    for pattern_rx, label in SPOOF_PATTERNS:
        if re.search(pattern_rx, domain, re.I):
            flags.append(f"⚠ {label} — domain mimics a real organization")
            score += 55
            break

    # ── 5. Suspicious local part ──────────────────────────────────────────────
    for kw in ALARM_KEYWORDS_LOCAL:
        if kw in local.replace("-", "").replace(".", ""):
            flags.append(f"Email username contains suspicious keyword: '{kw}'")
            score += 25
            break

    # ── 6. Free email domain used to impersonate official org ─────────────────
    FREE_DOMAINS = {"gmail.com","yahoo.com","outlook.com","hotmail.com",
                    "ymail.com","rediffmail.com","protonmail.com"}
    official_impersonate = re.search(r"(bank|sbi|hdfc|rbi|gov|tax|uidai|paytm)", local)
    if domain in FREE_DOMAINS and official_impersonate:
        flags.append(f"Official-sounding name in free email domain — impersonation tactic")
        score += 45

    # ── 7. Subdomain abuse ────────────────────────────────────────────────────
    parts = domain.split(".")
    if len(parts) >= 4:
        flags.append("Domain has suspicious nested subdomains — common phishing technique")
        score += 20

    # ── 8. Number stuffing ────────────────────────────────────────────────────
    num_count = sum(c.isdigit() for c in local)
    if num_count >= 6:
        flags.append("Local part contains many digits — may be auto-generated scam address")
        score += 15

    # ── 9. Hyphen / random string domain ─────────────────────────────────────
    domain_base = domain.rsplit(".", 1)[0] if "." in domain else domain
    hyphen_count = domain_base.count("-")
    if hyphen_count >= 3:
        flags.append(f"Domain has {hyphen_count} hyphens — often used to create convincing fake domains")
        score += 20

    score = min(score, 100)
    risk  = "HIGH" if score >= 60 else "MEDIUM" if score >= 30 else "LOW"

    safe_tips = {
        "HIGH":   [
            "Do NOT click any links in emails from this address",
            "Do not reply or provide any personal/financial information",
            "Report to cybercrime.gov.in or phishing@cert-in.org.in",
        ],
        "MEDIUM": [
            "Verify by contacting the organization through their official website",
            "Do not share OTP, passwords, or bank details",
            "Check for spelling differences from the real domain",
        ],
        "LOW":    [
            "No major red flags detected",
            "Always verify before clicking links in unsolicited emails",
        ],
    }

    return {
        "input":      email,
        "type":       "email",
        "risk_score": score,
        "risk_level": risk,
        "flags":      flags if flags else ["No suspicious patterns detected in this email"],
        "metadata":   {
            "domain":       domain,
            "local_part":   local,
            "trusted":      False,
            "subdomain_depth": len(parts),
        },
        "safe_tips":  safe_tips[risk],
        "report_url": "https://cybercrime.gov.in",
    }
