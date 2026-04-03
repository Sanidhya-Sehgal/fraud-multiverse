# Fraud Multiverse v2 - Real-Time Scam Detection

Fraud Multiverse is a full-stack fraud analysis app with a FastAPI backend and React frontend.
It now supports an automated regex-first routing agent that classifies input and triggers live API calls, then stores each analysis event in TigerGraph.

## Features

| Input type | Detection approach |
| --- | --- |
| Phone number | Fraud DB lookup + pattern checks + phonenumbers validation + live phone API + optional Telegram phone search |
| IP address | Live IP intelligence lookup (geo/ASN/proxy signals) + scoring |
| Email address | Fraud DB lookup + spoofing/domain heuristics + live email validator API |
| UPI ID | Fraud DB lookup + PSP handle checks + impersonation keywords |
| Message/SMS | TF-IDF + Logistic Regression + rule-based scam patterns |
| Username / Telegram handle | Sherlock-style social presence scan + Telegram public profile check |
| Domain | RDAP WHOIS-style lookup + heuristics |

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
POST /analyze           - Universal analyzer (auto-detects phone/ip/email/upi/domain/username/telegram/message)
POST /analyze/message   - Message-only analyzer
POST /report            - Report suspicious item
GET  /stats             - Fraud DB + model stats
GET  /health            - Health check
```

Example payload for POST /analyze:

```json
{ "query": "9999999999" }
{ "query": "8.8.8.8" }
{ "query": "kyc@rbi-india.xyz" }
{ "query": "support_team_007" }
{ "query": "fake-kyc-alert.xyz" }
{ "query": "Your KYC expired click here..." }
{ "query": "reward@ybl", "type": "upi" }
```

## Automation Flow

`POST /analyze` now runs an automation pipeline:

1. Regex classifier identifies the most likely entity type.
2. Type-specific analyzers run (phone/email/upi/message/domain/username/telegram).
3. External OSINT APIs are called depending on type.
4. A graph event is written to TigerGraph (`AnalysisEvent` -> entity vertex).

The response includes:

- `automation` summary (agent name, provider count, graph write status)
- `graph_write` status payload
- `external_sources` (raw provider responses) when available

## Telegram Lookup Setup

Telegram username checks can use either the public `t.me/<username>` page or the official Telegram API via Telethon.

To enable the official path, configure:

```env
TELEGRAM_API_ID=123456
TELEGRAM_API_HASH=your_api_hash
TELEGRAM_SESSION_NAME=telegram_lookup
```

You can get `TELEGRAM_API_ID` and `TELEGRAM_API_HASH` from https://my.telegram.org. Telethon uses a local session file by default, so `TELEGRAM_SESSION_NAME` is just the file base name. The first login creates the `.session` file; after that, the app reuses it automatically. This setup is suitable for resolving public usernames and checking whether an account exists.

Telegram does not provide a general official API to search arbitrary phone numbers globally. For phone-number-to-Telegram enrichment, the app still uses an optional webhook integration.

If you want phone-number-to-Telegram enrichment, configure an internal or third-party webhook that accepts `GET ?phone=<number>` and returns JSON results:

```env
TELEGRAM_PHONE_LOOKUP_URL=https://your-service.example.com/telegram/lookup
TELEGRAM_PHONE_LOOKUP_TOKEN=optional-bearer-token
```

The webhook should return a JSON body with a `results` array. If that array is non-empty, the app will flag the number as appearing in Telegram lookup results.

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

This repo includes TigerGraph connection placeholders in backend/.env.example and an updated schema in tigergraph/schema_and_queries.gsql.
The pipeline writes one `AnalysisEvent` vertex per API call and links it to the entity (`Phone`, `Email`, `Domain`, `Username`, `Telegram`, `UPI`) via the `observed` edge.
You can then run k-hop traversals to uncover fraud rings and suspicious relationship chains.

## Helplines (India)

- 1930: Cyber Crime Helpline
- 14440: TRAI Spam Calls
- 1909: DND Violations
- 155260: RBI Banking Fraud
- cybercrime.gov.in: Online complaint portal
