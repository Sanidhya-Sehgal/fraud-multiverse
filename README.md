# Fraud Multiverse v2 - Real-Time Scam Detection

Fraud Multiverse is a full-stack fraud analysis app with a FastAPI backend and React frontend.
It detects suspicious phone numbers, emails, UPI IDs, and message content using rules, known-fraud data, and an ML classifier for messages.

## Features

| Input type | Detection approach |
| --- | --- |
| Phone number | Fraud DB lookup + pattern checks + phonenumbers validation |
| Email address | Fraud DB lookup + spoofing/domain heuristics + TLD risk checks |
| UPI ID | Fraud DB lookup + PSP handle checks + impersonation keywords |
| Message/SMS | TF-IDF + Logistic Regression + rule-based scam patterns |

## Project Structure

- backend: FastAPI API, data, services, ML logic
- frontend: Vite + React user interface
- tigergraph: Graph schema/query draft for relationship tracing

## Prerequisites

- Python 3.11, 3.12, or 3.13 recommended
- Node.js 18+
- npm

Note: Python 3.14 can fail with older pydantic-core builds. This repo now pins a newer pydantic version in backend/requirements.txt to avoid that issue.

## Local Setup

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend docs: http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend app: http://localhost:5173

## Docker (Microservices)

This repo now includes Dockerfiles for both services and a root compose file:

- backend/Dockerfile
- frontend/Dockerfile
- docker-compose.yml

Run both services together:

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

Access:

- Frontend: http://localhost:5173
- Backend API docs: http://localhost:8000/docs

Stop services:

```bash
docker compose down
```

Optional: run only backend container

```bash
cd backend
docker build -t fraud-multiverse-backend .
docker run --rm -p 8000:8000 --env-file .env fraud-multiverse-backend
```

## API Endpoints

```text
POST /analyze           - Universal analyzer (auto-detects type)
POST /analyze/message   - Message-only analyzer
POST /report            - Report suspicious item
GET  /stats             - Fraud DB + model stats
GET  /health            - Health check
```

Example payload for POST /analyze:

```json
{ "query": "9999999999" }
{ "query": "kyc@rbi-india.xyz" }
{ "query": "Your KYC expired click here..." }
{ "query": "reward@ybl", "type": "upi" }
```

## Sample Inputs

Phone:

```text
9999999999
1400001234
+91 98765 43210
```

Email:

```text
kyc@rbi-india-official.xyz
support@sbi-bank-alert.com
helpdesk@hdfc-secure.net
user@sbi.co.in
```

UPI:

```text
reward@ybl
helpdesk@upi
john@oksbi
rahul@hdfcbank
```

Message:

```text
Your SBI KYC expired. Update at sbi-kyc.xyz within 24 hours or account blocked.
Congratulations! You won Rs 25 lakh. Pay Rs 500 processing fee to claim prize.
Your account XXXX1234 credited Rs 5000. Balance: Rs 23,450. -SBI
```

## TigerGraph Integration Notes

This repo includes TigerGraph connection placeholders in backend/.env.example and a starter schema in tigergraph/schema_and_queries.gsql.
Planned graph use case: connect entities like phone, email, UPI, account, and device; then run k-hop traversals to uncover fraud rings and suspicious relationship chains.

## Helplines (India)

- 1930: Cyber Crime Helpline
- 14440: TRAI Spam Calls
- 1909: DND Violations
- 155260: RBI Banking Fraud
- cybercrime.gov.in: Online complaint portal
