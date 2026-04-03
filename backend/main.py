"""
Fraud Multiverse — Real Fraud Detection API v2
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import re, json
from pathlib import Path

from services.phone_service   import analyze_phone
from services.email_service   import analyze_email
from services.message_service import analyze_message
from services.upi_service     import analyze_upi

app = FastAPI(title="Fraud Multiverse API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class UniversalRequest(BaseModel):
    query: str
    type: Optional[str] = None

class MessageRequest(BaseModel):
    message: str

class ReportRequest(BaseModel):
    query: str
    type: str
    reason: Optional[str] = ""

def detect_type(query: str) -> str:
    q = query.strip()
    if re.match(r"^[\w.\-]+@[a-z]+$", q.lower()):
        return "upi"
    if re.match(r"^[\w.+\-]+@[\w.\-]+\.[a-zA-Z]{2,}$", q):
        return "email"
    digits = re.sub(r"[\s\-\+\(\)\.]", "", q)
    if digits.isdigit() and 7 <= len(digits) <= 15:
        return "phone"
    return "message"

@app.get("/")
async def root():
    return {"name": "Fraud Multiverse API v2", "status": "running"}

@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}

@app.post("/analyze")
async def analyze_universal(req: UniversalRequest):
    q    = req.query.strip()
    kind = req.type or detect_type(q)
    try:
        if kind == "phone":   result = analyze_phone(q)
        elif kind == "email": result = analyze_email(q)
        elif kind == "upi":   result = analyze_upi(q)
        elif kind == "message": result = analyze_message(q)
        else: raise HTTPException(status_code=400, detail=f"Unknown type: {kind}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    result["detected_type"] = kind
    return result

@app.post("/analyze/message")
async def analyze_message_endpoint(req: MessageRequest):
    return analyze_message(req.message)

@app.post("/report")
async def report_fraud(req: ReportRequest):
    return {
        "status": "reported",
        "message": f"'{req.query}' flagged as {req.type} fraud.",
        "next_step": "Report at: https://cybercrime.gov.in or call 1930",
    }

@app.get("/stats")
async def get_stats():
    with open(Path(__file__).parent / "data" / "fraud_db.json") as f:
        db = json.load(f)
    return {
        "scam_numbers": len(db["scam_numbers"]),
        "scam_emails":  len(db["scam_emails"]),
        "scam_upi":     len(db["scam_upi"]),
        "scam_domains": len(db["scam_domains"]),
        "ml_model": "TF-IDF + Logistic Regression",
        "methods": ["ML classification","Rule-based patterns","Fraud DB lookup","Domain heuristics"],
    }
