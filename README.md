# NyayaAI — AI-Powered Legal Intelligence & Workflow Platform

> Legal document and workflow platform. The assistant provides clearly labeled general
> information when reviewed official sources are not available, and citations when they are.

![Status](https://img.shields.io/badge/status-MVP-yellow)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20FastAPI%20%2B%20Python-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Modules Shipped (MVP v1)](#modules-shipped-mvp-v1)
- [Quick Start (Local Dev)](#quick-start-local-dev)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Disclaimer](#disclaimer)

---

## Overview

**NyayaAI** transforms legal assistance from simple Q&A into an intelligent, structured, and workflow-driven experience. It is designed to help Indian citizens, legal professionals, businesses, NGOs, and government agencies simplify complex legal processes using AI.

The platform does NOT replace lawyers — it acts as an intelligent legal companion that prepares users *before* they approach a legal professional.

### What it does

1. **Document Intelligence** — Upload supported PDF/image/TXT files. OCR and model-backed analysis run only when their dependencies and services are available; failures are surfaced as unavailable/failed rather than fabricated summaries. Regex dates are explicitly uncertain text matches.

2. **AI Legal Assistant** — Uses reviewed official references and citations when the legal index is ready. Until then, it answers with clearly labeled general information and does not invent citations. OpenRouter availability and free-tier quotas can affect responses.

3. **Preparation Planner** — Turns a free-text situation or selected case type into a structured plan. It can auto-detect common categories, including road accidents, and uses category-specific templates if the model is unavailable or returns a generic category. Explicit case-type selections take precedence over a model's `other` classification. Fallback steps do not invent deadlines.

4. **Draft Generator** — Render five plain-text templates. Missing fields remain explicit placeholders, original text values are preserved, and each draft carries a preliminary-only advocate-review disclaimer. The UI displays draft text as text, not HTML.

---

## Architecture

```mermaid
flowchart LR
  visitor(["Visitor<br/>Browser"]):::surface

  subgraph edge["01 · Web entry"]
    direction TB
    proxy["Caddy reverse proxy<br/>:81 · routes by path"]:::edgeNode
    web["Next.js 16<br/>Landing page · workspace · auth"]:::surface
    api["FastAPI<br/>REST API · JWT auth"]:::service
    proxy -->|web routes| web
    proxy -->|/api/*| api
    web -. "local development rewrite" .-> api
  end

  visitor -->|page request| proxy
  visitor -->|same-origin API request| proxy

  subgraph app["02 · Application services"]
    direction TB
    auth["Auth<br/>bcrypt · JWT"]:::service
    documents["Documents<br/>upload · ownership · status"]:::service
    assistant["Legal assistant<br/>review-gated retrieval"]:::service
    tools["Preparation tools<br/>workflows · drafts"]:::service
    api --> auth
    api --> documents
    api --> assistant
    api --> tools
  end

  subgraph ai["03 · AI & evidence"]
    direction TB
    ocr["PDF text extraction + Tesseract OCR"]:::aiNode
    analysis["Document analysis<br/>validated structured output"]:::aiNode
    workflow["Workflow generation<br/>case-aware model or template"]:::aiNode
    review["Reviewed legal sources<br/>allowlist · dated review · hashes"]:::reviewNode
    embeddings["Embeddings<br/>sentence-transformers · optional"]:::aiNode
    retrieval["Evidence checks<br/>freshness · metadata · relevance"]:::reviewNode
    model["Hugging Face<br/>Inference Providers · optional"]:::aiNode
    templates["Draft templates<br/>Jinja2"]:::aiNode

    documents --> ocr --> analysis
    analysis -->|when configured| model
    tools --> workflow
    workflow -->|when configured| model
    assistant --> retrieval
    review --> embeddings --> retrieval
    retrieval -->|only with valid reviewed evidence| model
    tools --> templates
  end

  subgraph data["04 · Persistent data"]
    direction TB
    database[("SQLite · development<br/>PostgreSQL · production")]:::dataNode
    uploads[("Local document storage<br/>per-user uploads")]:::dataNode
    vectors[("Qdrant<br/>persistent legal index")]:::dataNode
  end

  auth --> database
  documents --> database
  documents --> uploads
  assistant --> database
  tools --> database
  embeddings --> vectors
  retrieval <--> vectors

  classDef surface fill:#F7F5EF,stroke:#9AA795,color:#203E2D,stroke-width:1.5px
  classDef edgeNode fill:#E8E3D2,stroke:#9A7F3F,color:#493D20,stroke-width:1.5px
  classDef service fill:#E8EFE6,stroke:#58745D,color:#203E2D,stroke-width:1.5px
  classDef aiNode fill:#F2EEE2,stroke:#B19B5D,color:#493D20,stroke-width:1.5px
  classDef reviewNode fill:#E5EEE7,stroke:#315441,color:#203E2D,stroke-width:2px
  classDef dataNode fill:#F4F0E5,stroke:#9A7F3F,color:#493D20,stroke-width:1.5px
  style edge fill:#FBFAF6,stroke:#D9DED4,stroke-width:1px
  style app fill:#FBFAF6,stroke:#D9DED4,stroke-width:1px
  style ai fill:#FBFAF6,stroke:#D9DED4,stroke-width:1px
  style data fill:#FBFAF6,stroke:#D9DED4,stroke-width:1px
  linkStyle default stroke:#849181,stroke-width:1.5px
```

**Request flow:** Caddy serves the Next.js site and sends `/api/*` requests to FastAPI. In local development, Next.js can also rewrite API requests directly to FastAPI. Uploaded documents are saved per user, then OCR and model analysis run when their optional services are configured. Legal chat uses reviewed, current, relevant source text and citations when available; otherwise it returns clearly labeled general information without claiming source verification.

### Tech Stack

| Layer | Tech | Notes |
|-------|------|-------|
| Frontend | Next.js 16, TypeScript, Tailwind CSS, shadcn/ui | Single-page tabbed app |
| Backend | FastAPI (Python 3.12), SQLAlchemy, Pydantic v2 | Async, modular monolith |
| Auth | JWT (python-jose) + bcrypt | Email + password |
| OCR | PyMuPDF + Tesseract | Embedded PDF text first; scanned pages and images use OCR |
| LLM | OpenAI-compatible API (OpenRouter configured by default) | Hugging Face Router remains supported; keep keys on the backend |
| Embeddings | Optional sentence-transformers (`requirements-embeddings.txt`) | Real vectors only |
| Vector store | Qdrant | Persistent local path in dev/test; server + API key in production; no RAM fallback |
| Drafts | Jinja2 templates | 5 templates shipped |
| DB | SQLite (dev) / PostgreSQL (prod) | Easy swap via env var |

---

## Backend capabilities and availability

### Document Intelligence
- Upload PDF / image / TXT up to the configured limit with streamed size checks and server-generated file paths
- OCR and model analysis require their runtime dependencies and services; failures are surfaced rather than fabricated
- Structured model responses are validated before saving
- Regex date matches are explicitly uncertain and are not declared legal deadlines
- OCR text remains available when OCR succeeds but model analysis is unavailable
- Background processing reports status through the document endpoint

### AI Legal Assistant (review-gated)
- Chat interface with conversation history
- Real embeddings and persistent Qdrant storage; no process-only index
- Ingestion is explicit and accepts only reviewed records from the India Code allowlist
- Source hashes are pinned at human review; changes invalidate ingestion/retrieval pending another review
- Retrieval checks jurisdiction, effective date when present, review freshness and relevance
- `/api/chat/status` and each chat response expose structured availability state; citations contain statute, section, official URL, jurisdiction and review date
- Unsupported or uncited model output is withheld; retrieved text is treated as untrusted reference data

### Workflow Generator
- Free-text description → structured workflow
- Auto-detects common categories or accepts an explicit case-type hint; an explicit selection takes precedence over the model's classification
- Category-specific fallback plans cover road accidents, property, consumer, employment, family, criminal, tax, RTI, and civil matters
- Unknown situations receive a plan that includes the user's description instead of the same generic summary
- Validates model-generated step structure, values, and score bounds
- If the model returns a generic answer or `other` despite a recognized category, the matching fallback is returned with `analysis_status: template_fallback`
- Fallbacks do not invent deadlines; generated dates are planning estimates, never legal deadlines
- Editing the description or case type clears the previous result so it cannot be mistaken for a plan for the changed situation

### Draft Generator
- 5 templates shipped: RTI Application, Consumer Complaint, Legal Notice, Affidavit, Rental Agreement
- Dynamic form fields per template
- Drafts are stored as plain text without HTML entity transformations; browser rendering uses text nodes
- Watermarked as "preliminary — review by advocate"
- Copy to clipboard + download as .txt
- Saved drafts list for re-use

---

## Quick Start (Local Dev)

### Prerequisites
- Python 3.10+
- Node.js 18+ / Bun
- ~2 GB disk space

### 1. Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env to set LLM_API_KEY and a strong production JWT_SECRET (see below)

# Start the backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be at `http://localhost:8000`. Swagger docs at `/docs`.

### 2. Frontend setup

```bash
# From project root
bun install  # or npm install
bun run dev  # or npm run dev
```

Frontend will be at `http://localhost:3000`.

### 3. Try the demo

Open `http://localhost:3000` and create an account, or use the development demo sign-in. To enable the shared demo, copy `backend/.env.example` to `backend/.env`, keep `DEMO_LOGIN_ENABLED=true` and `APP_ENV=development`, then restart the backend. Sign in with `demo@nyayaai.example.com` / `NyayaDemo2026!`. Everyone shares the same workspace; never store personal or real case information there. Production startup rejects demo-login mode.

---

## API Documentation

Full interactive docs available at `http://localhost:8000/docs` once backend is running.

### Key Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/documents/upload` | Upload document (multipart) |
| GET | `/api/documents` | List user's documents |
| GET | `/api/documents/{id}` | Get document + AI analysis |
| POST | `/api/documents/{id}/reanalyze` | Re-run AI analysis |
| GET | `/api/chat` | List chats |
| POST | `/api/chat` | Create chat |
| GET | `/api/chat/{id}` | Get chat with messages |
| GET | `/api/chat/status` | Legal source/model/index availability |
| POST | `/api/chat/message` | Send message → grounded answer or explicit unavailable state |
| DELETE | `/api/chat/{id}` | Delete chat |
| POST | `/api/tools/workflow` | Generate workflow |
| GET | `/api/tools/drafts/templates` | List draft templates |
| POST | `/api/tools/drafts` | Generate draft |
| GET | `/api/tools/drafts` | List saved drafts |

---

## Configuration

Backend reads from `backend/.env`. Key settings:

```bash
# OpenRouter's OpenAI-compatible API
LLM_API_KEY=your_openrouter_api_key
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_MODEL=openrouter/free

# Or retain legacy Hugging Face configuration (used when LLM_* is blank)
HF_TOKEN=hf_your_token_here
HF_MODEL=meta-llama/Llama-3.1-8B-Instruct
HF_API_BASE_URL=https://router.huggingface.co/v1

# Optional real semantic retrieval; Q&A remains disabled until source review and ingestion
EMBEDDING_ENABLED=false
EMBED_MODEL=BAAI/bge-small-en-v1.5
QDRANT_COLLECTION=nyayaai_legal_kb
QDRANT_LOCAL_PATH=./data/qdrant  # dev/test persistent path
# Production: QDRANT_URL=https://... and QDRANT_API_KEY=...
LEGAL_SOURCE_MAX_REVIEW_AGE_DAYS=180

# Production database (SQLite works for dev)
DATABASE_URL=postgresql://user:pass@host:5432/nyayaai

# JWT secret — CHANGE THIS for production
JWT_SECRET=generate-a-unique-random-secret-at-least-32-characters

# OCR language
OCR_LANG=en  # English is included in the Render Docker image
```

For production, set `APP_ENV=production`, `APP_DEBUG=false`, a high-entropy `JWT_SECRET` (at least 32 characters), and `CORS_ORIGINS` to a JSON array of exact origins. Startup rejects weak production secrets, wildcard CORS, and debug mode. Without `LLM_API_KEY` (or legacy `HF_TOKEN`), model-backed workflows and document analysis are unavailable. `LLM_BASE_URL` and `LLM_MODEL` select an OpenAI-compatible provider. The local example uses OpenRouter's `openrouter/free` router; the Render blueprint pins `google/gemma-4-31b-it:free`. Free model availability and rate limits vary, so use synthetic data with free-tier services and never send sensitive legal documents through them. Keep provider keys in backend secrets, never in `NEXT_PUBLIC_*`. PDFs use embedded text first; scanned pages and images use Tesseract OCR. The Render image installs Tesseract English; install additional language packs before setting `OCR_LANG` to another language. OCR and AI-analysis failures are reported separately; the filename is never treated as extracted text. To enable citation-backed legal answers, a qualified reviewer must pin the exact official PDF hash, review date and currentness, then configure persistent Qdrant and embeddings and run the ingestion command described in [`docs/legal-sources/README.md`](docs/legal-sources/README.md). Until then, chat falls back to general information, clearly labeled without official citations. The app does not fetch statutes at startup and never falls back to process memory. Embedding model dependencies remain optional in `backend/requirements-embeddings.txt`.

---

## Deployment

### Recommended: Render (free tier)

#### Backend (FastAPI on Render)
1. Push repo to GitHub
2. New Web Service on Render → connect repo
3. Build command: `pip install -r backend/requirements.txt`
4. Start command: `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Set `APP_ENV=production`, `APP_DEBUG=false`, a strong `JWT_SECRET`, and exact `CORS_ORIGINS`; add your OpenRouter API key as the secret `LLM_API_KEY` to enable model-backed workflows and document analysis
6. Add Postgres database (free tier) → set DATABASE_URL
7. For legal Q&A, install `backend/requirements-embeddings.txt`, configure production Qdrant (`QDRANT_URL` and `QDRANT_API_KEY`), then ingest only sources that have completed the review process. Q&A remains unavailable until this is complete.

#### Frontend (Next.js on Render or Vercel)
1. Push repo to GitHub
2. Create a Next.js web service and connect the repository
3. Set `API_PROXY_TARGET` to the deployed FastAPI service origin (without `/api`) in Vercel Production and Preview environments. If Preview is left unset, it relays through the stable production proxy at `https://nyaya-ai-v2-r3zx.vercel.app`.
4. Build with `npm run build` (or `bun run build`) and start with `npm run start` (or `bun run start`)
5. Redeploy after changing the backend target. The frontend forwards same-origin `/api/*` calls to FastAPI, so browser CORS does not interfere with login and app requests.

### Alternative: Railway / Fly.io / HuggingFace Spaces

The FastAPI backend deploys cleanly to any container host. The Next.js frontend
deploys to Vercel or any Next.js-compatible host.

---

## Project Structure

```
.
├── backend/                       # Python FastAPI backend
│   ├── app/
│   │   ├── main.py                # FastAPI entrypoint
│   │   ├── core/
│   │   │   ├── config.py          # Settings (env vars)
│   │   │   ├── security.py        # JWT + bcrypt
│   │   │   └── deps.py            # FastAPI dependencies
│   │   ├── db/
│   │   │   ├── session.py         # SQLAlchemy engine + session
│   │   │   └── models.py          # ORM models (User, Document, Chat, ...)
│   │   ├── api/
│   │   │   ├── auth.py            # /api/auth/*
│   │   │   ├── documents.py       # /api/documents/*
│   │   │   ├── chat.py            # /api/chat/*
│   │   │   ├── tools.py           # /api/tools/workflow + /drafts
│   │   │   └── schemas.py         # Pydantic schemas
│   │   ├── services/
│   │   │   ├── ocr_service.py     # PDF text extraction + Tesseract OCR
│   │   │   ├── llm_service.py     # OpenAI-compatible LLM client
│   │   │   ├── embed_service.py   # Embeddings + vector store
│   │   │   ├── rag_service.py     # RAG + KB seeding
│   │   │   ├── doc_intelligence.py
│   │   │   ├── workflow_generator.py
│   │   │   └── draft_generator.py
│   │   └── templates/             # Jinja2 draft templates
│   │       ├── rti_application.txt.j2
│   │       ├── consumer_complaint.txt.j2
│   │       ├── legal_notice.txt.j2
│   │       ├── affidavit.txt.j2
│   │       └── rental_agreement.txt.j2
│   ├── data/                      # SQLite + uploaded files (gitignored)
│   ├── requirements.txt
│   └── .env.example
├── mini-services/                 # Bun mini-service launcher
│   └── nyayaai-backend/
│       ├── index.ts                # Spawns Python uvicorn (detached)
│       └── package.json
├── src/                           # Next.js frontend
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx               # Main SPA (4 tabs)
│   │   └── globals.css
│   ├── components/ui/             # shadcn/ui components
│   └── lib/
│       ├── api.ts                 # Backend API client
│       └── utils.ts
├── package.json                   # Next.js deps
├── Caddyfile                      # Gateway config (port 81)
└── README.md                      # This file
```

---

## Roadmap

### v1 (shipped)
- ✅ Doc Intelligence (OCR + AI analysis)
- ✅ RAG Legal Assistant
- ✅ Workflow Generator
- ✅ Draft Generator (5 templates)
- ✅ JWT auth + email/password

### v2 (planned)
- ⬜ Case Companion workspace (timeline, evidence, witnesses, reminders)
- ⬜ Multilingual UI (Hindi, Tamil, Telugu, Marathi, Bengali, Gujarati, Punjabi, Kannada)
- ⬜ Voice input / TTS for accessibility
- ⬜ DigiLocker integration
- ⬜ eCourts API integration
- ⬜ Additional Tesseract language packs beyond English
- ⬜ Specialized vertical modules (property, consumer, family, startup)

### v3 (vision)
- ⬜ Government API integration (GST, MCA, IT)
- ⬜ Compliance management for businesses
- ⬘ AI-assisted hearing preparation
- ⬘ Verified lawyer network + referral

---

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -m 'Add your feature'`
4. Push: `git push origin feature/your-feature`
5. Open a Pull Request

### Code style
- Python: Black formatter, isort, type hints required
- TypeScript: ESLint + Prettier (configs included)
- Commit messages: conventional commits

---

## Disclaimer

NyayaAI is an **AI-powered legal assistance tool**, NOT a lawyer. Every output —
document analysis, chat answer, workflow, draft — is preliminary and must be
reviewed by a qualified advocate admitted to practice in India.

The platform does NOT:
- Provide independent legal advice
- Replace consultation with a licensed lawyer
- Guarantee legal outcomes
- Constitute an attorney-client relationship

The platform DOES:
- Help you understand legal documents in plain language
- Organize your case information
- Generate first drafts of common legal documents
- Cite the legal sources it draws from
- Prepare you for a more efficient consultation with a real advocate

For any legal matter, always consult a qualified legal professional.

---

## License

MIT License — see [LICENSE](LICENSE) file.

---

## Acknowledgments

Built with these open-source tools and services:
- [FastAPI](https://fastapi.tiangolo.com/)
- [Next.js](https://nextjs.org/)
- [Tesseract OCR](https://github.com/tesseract-ocr/tesseract)
- [PyMuPDF](https://pymupdf.readthedocs.io/)
- [Qdrant](https://qdrant.tech/)
- [sentence-transformers](https://www.sbert.net/)
- [shadcn/ui](https://ui.shadcn.com/)
- [OpenRouter](https://openrouter.ai/) (optional OpenAI-compatible model provider)

Legal knowledge base content sourced from publicly available Indian legislation
(RTI Act 2005, Consumer Protection Act 2019, IPC 1860, Indian Easements Act 1882,
Delhi Rent Control Act 1958, Industrial Disputes Act 1947).
