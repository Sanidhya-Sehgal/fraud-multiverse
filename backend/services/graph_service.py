"""TigerGraph persistence for analysis events and entity relationships."""

from __future__ import annotations

import os
import time
from typing import Any

import httpx


def _risk_value(result: dict[str, Any]) -> int:
    try:
        return int(result.get("risk_score", 0))
    except Exception:
        return 0


class TigerGraphClient:
    def __init__(self) -> None:
        self.host = os.getenv("TG_HOST", "").rstrip("/")
        self.graph = os.getenv("TG_GRAPH", "FraudMultiverse")
        self.username = os.getenv("TG_USERNAME", "tigergraph")
        self.password = os.getenv("TG_PASSWORD", "")
        self.secret = os.getenv("TG_SECRET", "")
        self.token = os.getenv("TG_TOKEN", "")
        self.timeout = float(os.getenv("TG_TIMEOUT", "8"))

    @property
    def ready(self) -> bool:
        return bool(self.host and self.graph and (self.token or (self.username and self.password and self.secret)))

    async def _issue_token(self) -> str:
        if self.token:
            return self.token

        if not self.host or not self.secret:
            return ""

        url = f"{self.host}/requesttoken"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(url, params={"secret": self.secret})
                response.raise_for_status()
                data = response.json()
                token = data.get("token")
                if token:
                    self.token = token
                    return token
        except Exception:
            return ""
        return ""

    async def write_event(self, query: str, entity_type: str, result: dict[str, Any]) -> dict[str, Any]:
        if not self.ready:
            return {"stored": False, "reason": "TigerGraph not configured"}

        token = await self._issue_token()
        if not token:
            return {"stored": False, "reason": "Unable to acquire TigerGraph token"}

        risk = _risk_value(result)
        fraud_flag = risk >= 60
        event_id = f"evt_{int(time.time())}_{abs(hash(query)) % 1_000_000}"
        clean = query.strip().lower()

        vertices: dict[str, Any] = {
            "AnalysisEvent": {
                event_id: {
                    "timestamp": int(time.time()),
                    "input": query,
                    "entity_type": entity_type,
                    "risk_score": risk,
                    "risk_level": result.get("risk_level", "LOW"),
                }
            }
        }
        edges: dict[str, Any] = {}

        vertex_map = {
            "phone": ("Phone", clean, {"label": clean, "fraud_flag": fraud_flag, "risk_score": risk}),
            "upi": ("UPI", clean, {"label": clean, "fraud_flag": fraud_flag}),
            "telegram": ("Telegram", clean, {"label": clean, "fraud_flag": fraud_flag}),
            "email": ("Email", clean, {"label": clean, "fraud_flag": fraud_flag, "risk_score": risk}),
            "domain": ("Domain", clean, {"label": clean, "fraud_flag": fraud_flag, "risk_score": risk}),
            "ip": ("IP", clean, {"label": clean, "fraud_flag": fraud_flag, "risk_score": risk}),
            "username": ("Username", clean, {"label": clean, "fraud_flag": fraud_flag, "risk_score": risk}),
        }

        mapped = vertex_map.get(entity_type)
        if mapped:
            v_type, v_id, attrs = mapped
            vertices.setdefault(v_type, {})[v_id] = attrs
            edges = {
                "AnalysisEvent": {
                    event_id: {
                        "observed": {
                            v_type: {
                                v_id: {"first_seen": int(time.time())}
                            }
                        }
                    }
                }
            }

        payload = {"vertices": vertices, "edges": edges}
        url = f"{self.host}/graph/{self.graph}"

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    url,
                    json=payload,
                    headers={"Authorization": f"Bearer {token}"},
                )
                response.raise_for_status()
                return {
                    "stored": True,
                    "vertex": mapped[0] if mapped else "AnalysisEvent",
                    "event_id": event_id,
                }
        except Exception as exc:
            return {
                "stored": False,
                "reason": str(exc),
            }


tigergraph_client = TigerGraphClient()
