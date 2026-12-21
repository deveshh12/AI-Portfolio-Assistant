# AI Portfolio Assistant

A data-driven developer portfolio with a profile-grounded AI assistant and a recruiter-facing job match report. The homepage, chat and matching features share one validated profile source.

<p align="center">
  <a href="https://ai-portfolio-assistant-one.vercel.app/">Live demo</a>
</p>

![AI Portfolio Assistant homepage](docs/assets/image.png)

## Features

- Responsive portfolio homepage with About, skills, projects, experience, education and contact sections.
- Reusable dark-first design system, light-mode toggle, responsive layouts and reduced-motion support.
- Interactive AI chat on the homepage, in a floating widget and at `/chat`, sharing conversation state.
- Token-by-token Groq response streaming over Server-Sent Events, with stop, retry, copy and clear controls.
- Profile-grounded answers that say when information is unavailable and honor the profile's `unknown_topics` list.
- Recruiter job-fit analysis at `/match`, with evidence, gaps, a scored report and print-to-PDF support.
- Profile content served by FastAPI from `backend/data/profile.json`; projects and skills render from data collections.
- Backend request limits, input size validation, CORS origin allowlisting, structured logs and prompt-injection safeguards.
- Health endpoint at `/health` for deployment checks and keep-warm monitoring.

## Architecture

```mermaid
flowchart LR
    Visitor[Recruiter or visitor] --> SPA[React SPA on Vercel]
    SPA -->|GET /api/profile| API[FastAPI on Render]
    SPA -->|POST /api/chat · SSE| API
    SPA -->|POST /api/match · JSON| API
    SPA -->|GET /health| API

    API --> Profile[Validated backend/data/profile.json]
    API --> Prompt[Prompt builder]
    Prompt --> Profile
    API -->|streaming chat completion| Groq[Groq API]
    API -->|JSON mode matching| Groq
    Groq -->|SSE tokens or JSON result| API
    API -->|validated response| SPA
```

The frontend is a Vite-built static app. Render runs the Python API separately. The browser never receives the Groq API key.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router |
| UI and motion | Framer Motion, lucide-react, Fontsource Inter and Space Grotesk |
| Backend | Python 3.11, FastAPI, Pydantic, Uvicorn, python-dotenv, httpx |
| AI | Groq OpenAI-compatible chat completions; streaming for chat and JSON mode for matching |
| Abuse controls | slowapi rate limits, request validation, injection phrase filter, CORS allowlist |
| Tests | pytest and FastAPI TestClient |
| Hosting | Vercel for frontend, Render native Python web service for backend |

## Design decisions and tradeoffs

### Why stream chat responses?

Chat uses Server-Sent Events so the first words can appear before the complete answer is ready. This reduces perceived wait time and lets visitors stop generation. It adds a streaming parser and cancellation/cleanup paths to the client and backend, so those paths need to stay covered as the chat evolves.

### How hallucinations are controlled

The system prompt is assembled from the current validated profile. It limits factual answers to that data, explicitly lists unknown topics, and asks the assistant to point to email when a detail is absent. Job matching scores only documented evidence and asks Groq for structured JSON that Pydantic validates; invalid output gets one retry.

These controls reduce unsupported answers, but an LLM can still make mistakes. The match JSON schema validates shape and types, not whether each claim is factually correct. Keep profile facts accurate and review important AI-generated claims.

### How prompt injection is handled

Chat history and job descriptions are serialized as data inside explicit untrusted-content delimiters. The system prompt tells the model to ignore instructions inside those values. A small backend filter rejects common direct override phrases before calling Groq, and request lengths are bounded.

The filter is intentionally lightweight: it catches obvious phrases, not every possible attack. The delimiters and system rules provide another layer, but prompt injection is not fully solved.

### Why one `profile.json`?

A single validated JSON document keeps public portfolio content and AI context in sync. A project, skill or experience entry can be added without changing React components, and the backend fails clearly if the profile no longer matches its Pydantic schema.

This is a good fit for a small personal portfolio. It has no admin editing workflow, and every AI request includes profile context. If the profile or traffic grows substantially, a database and a profile management tool could become a better fit.

## Local setup

Requires Python 3.11 and Node.js/npm. From the repository root, create and install the backend environment:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Set `GROQ_API_KEY` and `GROQ_MODEL` in `backend/.env`. Keep the key in the backend environment only. Set `ALLOWED_ORIGINS` to `http://localhost:5173` for local development. `GEMINI_API_KEY` and `GEMINI_MODEL` remain blank placeholders; the current chat and matching endpoints use Groq.

Start FastAPI in the backend terminal:

```powershell
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

In a second terminal, install and run the frontend:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev -- --host 0.0.0.0 --port 5173
```

Open `http://localhost:5173`. The API is at `http://localhost:8000`, and its health check is `http://localhost:8000/health`.

Run backend tests from `backend`:

```powershell
.\.venv\Scripts\python.exe -m pytest
```

## How to update the profile

Edit [`backend/data/profile.json`](backend/data/profile.json). Update the existing fields for the candidate's name, headline, summary, location, contact links, resume URL, education, experience, certifications and achievements. Add projects to `projects` and skills to the appropriate array under `skills`; the homepage maps these collections directly.

Maintain `last_updated` when you make a meaningful profile update. Add topics the assistant should explicitly decline to discuss to `unknown_topics`. Keep URLs as real `https://` links or empty/null values when unavailable. The API validates the profile on startup and rereads it on profile, chat and match requests. Refresh the homepage to fetch changed profile content. A schema error prevents the backend from starting and reports the invalid profile path.

## Deployment

The frontend is deployed at [ai-portfolio-assistant-one.vercel.app](https://ai-portfolio-assistant-one.vercel.app/).

### Render backend

1. Push the repository to GitHub and choose **New → Blueprint** in Render. Connect the repository and let Render read the root `render.yaml`.
2. Confirm it creates a native Python web service using `backend` as its root directory. Python is pinned by `backend/.python-version` and the Blueprint `PYTHON_VERSION` value.
3. Set `GROQ_API_KEY` to the secret Groq key and `GROQ_MODEL` to the desired model ID. Set `ALLOWED_ORIGINS` to the exact Vercel origin, such as `https://ai-portfolio-assistant-one.vercel.app` (no trailing slash).
4. Deploy and verify `https://<render-service>.onrender.com/health` returns `{"status":"ok"}`.

The service commands are `pip install -r requirements.txt` and `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

### Vercel frontend

1. Import the GitHub repo into Vercel, set **Root Directory** to `frontend`, and choose the **Vite** preset.
2. Set `VITE_API_URL` to `https://<render-service>.onrender.com` (no trailing slash).
3. Deploy. The included `frontend/vercel.json` rewrites client-side routes to `index.html`, so `/chat` and `/match` work on refresh.
4. If the Vercel hostname differs from the example above, update Render's `ALLOWED_ORIGINS` to the exact production origin and redeploy the backend.

### Keep the Render free service warm

The app pings `/health` when a page loads. For an external keep-warm monitor, create a free UptimeRobot **HTTP(s)** monitor for `https://<render-service>.onrender.com/health` and choose its 5-minute interval. This usually keeps a free Render web service active, but it is not an uptime guarantee. Render's free tier and UptimeRobot's interval details are subject to change; check the linked provider docs before relying on them.

- [Render free service limits](https://render.com/docs/free)
- [UptimeRobot monitoring intervals](https://help.uptimerobot.com/en/articles/11360876-what-is-a-monitoring-interval-in-uptimerobot)

## What I would improve next

- Add end-to-end tests for streaming cancellation, deep-link refreshes and recruiter flows across phone, tablet and desktop widths.
- Add a repeatable Lighthouse CI run and track performance, accessibility and best-practice scores on each release.
- Build a small evaluation set for profile questions, unknown-topic refusals, match score calibration and injection cases.
- Add CI for frontend builds, backend tests, profile validation and deployment configuration checks.
- If editing becomes frequent, add a safe profile editor with review/preview while keeping the JSON schema as the contract.
- Add request-level tracing and provider latency/error metrics without storing full chat messages or secrets.
