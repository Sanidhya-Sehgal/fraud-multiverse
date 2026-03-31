from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import httpx
import os
import json
import re

app = FastAPI(title="Fraud Multiverse API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── TigerGraph Config ─────────────────────────────────────────────────────────
TG_HOST     = os.getenv("TG_HOST",     "https://YOUR_SUBDOMAIN.i.tgcloud.io")
TG_GRAPH    = os.getenv("TG_GRAPH",    "FraudMultiverse")
TG_USERNAME = os.getenv("TG_USERNAME", "tigergraph")
TG_PASSWORD = os.getenv("TG_PASSWORD", "tigergraph123")
TG_SECRET   = os.getenv("TG_SECRET",   "")          # optional if using token
TG_TOKEN    = os.getenv("TG_TOKEN",    "")           # GSQL-generated bearer token

SCAM_KEYWORDS = [
    "earn money", "otp", "urgent", "click link", "verify now",
    "lottery", "prize", "win cash", "free offer", "limited time",
    "bank account", "send money", "wire transfer", "crypto investment",
    "double your money", "guaranteed returns", "act now", "congratulations",
    "suspicious activity", "your account", "confirm your", "kyc pending",
]

# ─────────────────────────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    id: str

class MessageScanRequest(BaseModel):
    message: str

# ── TigerGraph helpers ────────────────────────────────────────────────────────

async def get_tg_token() -> str:
    """Obtain a bearer token from TigerGraph. Returns cached token if set."""
    if TG_TOKEN:
        return TG_TOKEN
    async with httpx.AsyncClient(verify=False) as client:
        resp = await client.post(
            f"{TG_HOST}/restpp/requesttoken",
            json={"graph": TG_GRAPH, "secret": TG_SECRET},
            timeout=10,
        )
        resp.raise_for_status()
        return resp.json()["results"]["token"]


async def run_khop_query(node_id: str, hops: int = 2) -> dict:
    """Call the installed k_hop GSQL query via GSQL REST endpoint."""
    try:
        token = await get_tg_token()
        async with httpx.AsyncClient(verify=False) as client:
            resp = await client.get(
                f"{TG_HOST}/restpp/query/{TG_GRAPH}/k_hop",
                params={"source_id": node_id, "k": hops},
                headers={"Authorization": f"Bearer {token}"},
                timeout=15,
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception as e:
        print(f"TigerGraph query failed: {e}")
    # ── Fallback: rich mock graph for demo ───────────────────────────────────
    return build_mock_graph(node_id)


def build_mock_graph(node_id: str) -> dict:
    """Return a realistic mock graph when TigerGraph is unreachable."""
    nodes = [
        {"v_id": node_id,        "v_type": "Phone",    "attributes": {"fraud_flag": False, "label": node_id}},
        {"v_id": "upi_scam001",  "v_type": "UPI",      "attributes": {"fraud_flag": True,  "label": "upi_scam001"}},
        {"v_id": "dev_shared01", "v_type": "Device",   "attributes": {"fraud_flag": True,  "label": "dev_shared01"}},
        {"v_id": "tg_scam999",   "v_type": "Telegram", "attributes": {"fraud_flag": True,  "label": "tg_scam999"}},
        {"v_id": "9123456789",   "v_type": "Phone",    "attributes": {"fraud_flag": True,  "label": "9123456789"}},
        {"v_id": "upi_safe002",  "v_type": "UPI",      "attributes": {"fraud_flag": False, "label": "upi_safe002"}},
        {"v_id": "dev_clean02",  "v_type": "Device",   "attributes": {"fraud_flag": False, "label": "dev_clean02"}},
        {"v_id": "8800001234",   "v_type": "Phone",    "attributes": {"fraud_flag": False, "label": "8800001234"}},
    ]
    edges = [
        {"e_type": "transacted_with", "from_id": node_id,       "to_id": "upi_scam001"},
        {"e_type": "shares_device",   "from_id": node_id,       "to_id": "dev_shared01"},
        {"e_type": "linked_to",       "from_id": "dev_shared01","to_id": "9123456789"},
        {"e_type": "linked_to",       "from_id": "tg_scam999",  "to_id": "9123456789"},
        {"e_type": "transacted_with", "from_id": node_id,       "to_id": "upi_safe002"},
        {"e_type": "shares_device",   "from_id": "8800001234",  "to_id": "dev_clean02"},
        {"e_type": "linked_to",       "from_id": node_id,       "to_id": "tg_scam999"},
        {"e_type": "linked_to",       "from_id": node_id,       "to_id": "8800001234"},
    ]
    return {"results": [{"nodes": nodes, "edges": edges}]}


# ── Fraud scoring ─────────────────────────────────────────────────────────────

def calculate_fraud_score(graph_data: dict) -> tuple[int, list[str]]:
    score = 0
    reasons = []
    results = graph_data.get("results", [{}])
    nodes   = results[0].get("nodes", []) if results else []
    edges   = results[0].get("edges", []) if results else []

    fraud_nodes = {n["v_id"] for n in nodes if n.get("attributes", {}).get("fraud_flag")}

    if fraud_nodes:
        score += 40
        reasons.append(f"Connected to {len(fraud_nodes)} flagged fraud node(s)")

    device_fraud = any(
        e["e_type"] == "shares_device" and
        (e.get("to_id") in fraud_nodes or e.get("from_id") in fraud_nodes)
        for e in edges
    )
    if device_fraud:
        score += 20
        reasons.append("Shares device with a known fraud node")

    telegram_fraud = any(
        n["v_type"] == "Telegram" and n.get("attributes", {}).get("fraud_flag")
        for n in nodes
    )
    if telegram_fraud:
        score += 10
        reasons.append("Linked to a suspicious Telegram account")

    return min(score, 100), reasons


def get_risk_level(score: int) -> str:
    if score >= 70: return "HIGH"
    if score >= 40: return "MEDIUM"
    return "LOW"


def convert_to_graph_format(graph_data: dict, source_id: str) -> dict:
    results = graph_data.get("results", [{}])
    raw_nodes = results[0].get("nodes", []) if results else []
    raw_edges = results[0].get("edges", []) if results else []

    nodes, seen_nodes = [], set()
    for n in raw_nodes:
        nid = n["v_id"]
        if nid in seen_nodes:
            continue
        seen_nodes.add(nid)
        ff = n.get("attributes", {}).get("fraud_flag", False)
        color = "#ef4444" if ff else ("#facc15" if nid != source_id else "#3b82f6")
        nodes.append({
            "id":    nid,
            "label": n.get("attributes", {}).get("label", nid),
            "type":  n.get("v_type", "Unknown"),
            "fraud_flag": ff,
            "color": color,
            "isSource": nid == source_id,
        })

    edges, seen_edges = [], set()
    for e in raw_edges:
        key = f"{e['from_id']}-{e['to_id']}"
        if key in seen_edges:
            continue
        seen_edges.add(key)
        edges.append({
            "source": e["from_id"],
            "target": e["to_id"],
            "type":   e.get("e_type", "linked_to"),
        })

    return {"nodes": nodes, "edges": edges}


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"status": "Fraud Multiverse API running 🚀"}


@app.get("/health")
async def health():
    return {"status": "ok", "tigergraph_host": TG_HOST, "graph": TG_GRAPH}


@app.post("/analyze")
async def analyze(req: AnalyzeRequest):
    raw = await run_khop_query(req.id)
    score, reasons = calculate_fraud_score(raw)
    graph = convert_to_graph_format(raw, req.id)
    return {
        "id":          req.id,
        "fraud_score": score,
        "risk_level":  get_risk_level(score),
        "reasons":     reasons if reasons else ["No suspicious connections found"],
        "graph_data":  graph,
    }


@app.post("/message-scan")
async def message_scan(req: MessageScanRequest):
    text = req.message.lower()
    hits = [kw for kw in SCAM_KEYWORDS if kw in text]
    prob = min(len(hits) / 4, 1.0)
    level = "HIGH" if prob >= 0.75 else "MEDIUM" if prob >= 0.4 else "LOW"
    return {
        "scam_probability": round(prob, 2),
        "risk_level":       level,
        "matched_keywords": hits,
        "message_length":   len(req.message),
    }


@app.get("/graph/{node_id}")
async def get_graph(node_id: str, hops: int = 2):
    raw   = await run_khop_query(node_id, hops)
    graph = convert_to_graph_format(raw, node_id)
    return graph
