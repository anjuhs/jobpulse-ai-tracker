# JobPulse AI — Full-Stack ATS Resume Analyzer & Application Tracker

An AI-powered career copilot that parses PDF resumes, scores them against target job descriptions using **Llama 3.3 70B (Groq)**, highlights matched and missing ATS keywords, generates tailored resume bullets, and tracks application statuses with automated 7-day follow-up reminders.

- **Live Web App (Vercel):** https://jobpulse-ai-tracker-7eb93ujhf-anjuhs.vercel.app/
- **Backend API Docs (Render):** [https://jobpulse-ai-tracker.onrender.com/docs](https://jobpulse-ai-tracker.onrender.com/docs)

## Tech Stack
- **Backend:** Python 3.12, FastAPI, SQLAlchemy, PyMuPDF, Pydantic
- **AI Inference:** Groq API (`llama-3.3-70b-versatile`) with strict JSON schema output
- **Database:** PostgreSQL (Neon Serverless) with automatic SQLite fallback
- **Frontend:** React (Vite), Tailwind CSS, Axios, Lucide Icons
- **Testing & CI/CD:** Pytest (`TestClient` + mocked LLM calls), GitHub Actions, Render, Vercel

## Key Features
1. **PDF Resume Ingestion (`POST /api/resumes/upload`):** Extracts raw text from uploaded PDF resumes and persists the active candidate profile in PostgreSQL.
2. **AI Resume-to-JD Gap Analysis (`POST /api/applications/analyze`):** Computes an ATS match score (`0–100%`), extracts matched and missing keywords, and rewrites 3 tailored experience bullets aligned to the target role.
3. **Application Pipeline & Follow-Up Alerts (`GET / PATCH /api/applications`):** Tracks application stages (`Saved`, `Applied`, `Interview`, `Offer`, `Rejected`) and flags roles due for 7-day follow-up.
4. **Automated CI Pipeline (`.github/workflows/ci.yml`):** Runs 6 isolated Pytest unit and integration tests on every push to `main`.
