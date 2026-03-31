# 🌐 Fraud Multiverse — Cross-Platform Scam Detection System

> Hackathon Prototype · TigerGraph + FastAPI + React + Cytoscape.js

---

## 📁 Project Structure

```
fraud-multiverse/
├── backend/
│   ├── main.py              # FastAPI app (analyze, message-scan endpoints)
│   ├── requirements.txt
│   └── .env.example         # TigerGraph credentials template
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Root layout (3-column: search | graph | score)
│   │   ├── components/
│   │   │   ├── GraphView.jsx    # Cytoscape.js graph renderer
│   │   │   ├── FraudScore.jsx   # Animated score ring + reasons
│   │   │   ├── SearchPanel.jsx  # ID input + demo shortcuts
│   │   │   └── MessageScanner.jsx # Keyword-based scam detector
│   │   ├── utils/api.js     # Axios API client
│   │   └── index.css        # Cyberpunk dark theme
│   ├── package.json
│   └── vite.config.js       # Proxies /api → localhost:8000
├── tigergraph/
│   └── schema_and_queries.gsql  # Full GSQL: schema + data + k_hop query
└── README.md
```

---

## ⚡ Quick Start (Demo Mode — No TigerGraph Needed)

The backend ships with a **rich mock dataset** that activates automatically when TigerGraph is unreachable. You can demo the full UI immediately.

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend will be live at: http://localhost:8000
Swagger docs:            http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend will be live at: http://localhost:5173

---

## 🐯 TigerGraph Cloud Setup

### Step 1 — Create a Free Cloud Instance

1. Go to https://tgcloud.io and sign up (free tier available)
2. Create a new solution — choose **Blank Graph**
3. Note your **subdomain** (e.g., `abc123.i.tgcloud.io`)

### Step 2 — Run the GSQL Schema

1. Open **TigerGraph Studio** → GSQL Editor
2. Paste and run the contents of `tigergraph/schema_and_queries.gsql` **in order**:
   - Section 1: `CREATE GRAPH`
   - Section 2+3: Vertex + Edge types
   - Section 5: Insert sample data
   - Section 6: Install `k_hop` query

### Step 3 — Get API Token

In GSQL:
```sql
CREATE SECRET my_secret
```
Note the secret, then call the REST token endpoint:
```bash
curl -X POST "https://YOUR_SUBDOMAIN.i.tgcloud.io/restpp/requesttoken" \
  -d '{"graph":"FraudMultiverse","secret":"YOUR_SECRET"}'
```

### Step 4 — Configure Backend

```bash
cd backend
cp .env.example .env
# Edit .env:
#   TG_HOST=https://YOUR_SUBDOMAIN.i.tgcloud.io
#   TG_GRAPH=FraudMultiverse
#   TG_SECRET=your_secret
```

Then restart the backend:
```bash
uvicorn main:app --reload --port 8000
```

The status dot in the header will turn **cyan** when TigerGraph is reachable.

---

## 🔌 API Reference

### `POST /analyze`
```json
// Request
{ "id": "9876543210" }

// Response
{
  "id": "9876543210",
  "fraud_score": 70,
  "risk_level": "HIGH",
  "reasons": [
    "Connected to 3 flagged fraud node(s)",
    "Shares device with a known fraud node"
  ],
  "graph_data": {
    "nodes": [...],
    "edges": [...]
  }
}
```

### `POST /message-scan`
```json
// Request
{ "message": "Urgent! Click link to verify OTP and earn money" }

// Response
{
  "scam_probability": 0.75,
  "risk_level": "HIGH",
  "matched_keywords": ["urgent", "click link", "otp", "earn money"],
  "message_length": 52
}
```

### `GET /graph/{node_id}?hops=2`
Returns raw graph data for a node.

---

## 🧠 Fraud Scoring Logic

| Rule | Score |
|------|-------|
| Any connected node has `fraud_flag = true` | +40 |
| Shares device with a fraud node | +20 |
| Linked to suspicious Telegram account | +10 |
| Maximum possible score | 100 |

Risk levels: `LOW` (0–39) · `MEDIUM` (40–69) · `HIGH` (70–100)

---

## 🎨 Demo Identifiers (pre-loaded mock data)

| ID | Expected Result |
|----|-----------------|
| `9876543210` | HIGH risk (mixed connections) |
| `9123456789` | HIGH risk (known fraudster) |
| `8800001234` | LOW risk (clean account) |
| `7700009999` | MEDIUM risk (suspicious UPI) |

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Graph DB | TigerGraph Cloud (REST API + GSQL) |
| Backend | FastAPI + httpx |
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS + custom CSS variables |
| Graph Viz | Cytoscape.js + cytoscape-fcose layout |
| HTTP | Axios (frontend) + httpx (backend) |
