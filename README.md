# AI Recruitment Suite

A full-stack recruitment workflow with:
- React + Vite + Tailwind recruiter dashboard and public candidate application page
- Node.js + Express + MongoDB API
- Python FastAPI agent using LangChain, LangGraph and Groq
- Resume upload to ImageKit, with a 7-day cleanup worker
- Recruiter login, job creation, application tracking, candidate review and interview scheduling
- SMTP email notifications

## Architecture
`frontend` -> `backend` -> `agent` (LangGraph + Groq)

Candidates use public URLs such as:
`https://your-domain.com/apply/<jobId>`

Recruiters use:
`https://your-domain.com/login`

## Requirements
- Node.js 20+
- Python 3.10+
- MongoDB
- Groq API key
- ImageKit account (public/private keys and URL endpoint)
- SMTP account for email delivery

## 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run create-admin
npm run dev
```
Set `AGENT_API_KEY` to a long random secret. Put the exact same value in `agent/.env`.
Set ImageKit and SMTP credentials. `IMAGEKIT_*` and SMTP are required for those features; the app still starts without them, but uploads/email will report configuration errors.

## 2. Agent
```bash
cd agent
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```
Set `GROQ_API_KEY`, `GROQ_MODEL` and `AGENT_API_KEY`.
The agent endpoint requires `X-Agent-API-Key` matching the backend secret.

## 3. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Set `VITE_API_URL=http://localhost:5000/api`.

## First login
Use the admin email and password entered by `npm run create-admin`.
Do not use default credentials. The create-admin script prompts for both.

## Main API routes
- `POST /api/auth/login`
- `GET /api/jobs` (recruiter)
- `POST /api/jobs` (recruiter)
- `GET /api/public/jobs/:id`
- `POST /api/public/jobs/:id/apply` (multipart form field: `resume`)
- `GET /api/applications`
- `PATCH /api/applications/:id/status`
- `POST /api/applications/:id/interview`
- `GET /api/health`

## Production checklist
- Use HTTPS and a production MongoDB deployment.
- Set strong JWT and agent secrets; store secrets in a secret manager.
- Restrict CORS to your deployed frontend origin.
- Configure ImageKit private access/origin restrictions as appropriate.
- Add malware scanning and file-type/content validation before production use.
- Add rate limiting, CAPTCHA or bot protection to public application submission.
- Review candidates with a human; LLM scores are decision-support signals, not hiring decisions.
- Use a durable queue (BullMQ/Redis or managed queue) for high-volume analysis and email.
- Configure SMTP provider policies and SPF/DKIM/DMARC.
- The cleanup worker runs every hour and deletes ImageKit files after 7 days. Ensure backend remains running; for production, use a durable scheduled worker.
