"""
Fraud Multiverse — Real Fraud Detection API v2
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import json
from pathlib import Path

from services.message_service import analyze_message
from services.automation_agent import run_automated_analysis
from services.input_classifier import detect_type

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
        result = await run_automated_analysis(q, kind)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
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
