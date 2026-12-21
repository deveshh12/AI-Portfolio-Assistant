# AI Portfolio

Starter monorepo for a React portfolio frontend and FastAPI backend.

## Run locally

One-time setup (from the repository root):

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
cd ..\frontend
npm install
Copy-Item .env.example .env
```

Backend (from the repository root):

```powershell
cd backend
..\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Frontend (in a second terminal from the repository root):

```powershell
cd frontend
npm run dev -- --host 0.0.0.0 --port 5173
```

The backend health check is `GET http://localhost:8000/health`.

The frontend design system is available at `http://localhost:5173/styleguide`.

## Production deployment (no Docker)

The backend is a native Python 3.11 Render web service. `backend/.python-version` and `render.yaml` pin Python to 3.11.9. Render's commands are `pip install -r requirements.txt` and `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. The frontend is a Vite project on Vercel; `frontend/vercel.json` sends SPA routes such as `/chat` and `/match` back to `index.html`.

### 1. Deploy the backend to Render

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint** and connect the repository. Render reads the root `render.yaml`; confirm the service root is `backend` and the runtime is Python.
3. Or create a **Web Service** manually with root directory `backend`, runtime **Python 3**, build command `pip install -r requirements.txt`, and start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
4. In the Render service environment, set:
   - `GROQ_API_KEY`: the secret Groq key (keep it on the backend).
   - `GROQ_MODEL`: the Groq model ID to use.
   - `ALLOWED_ORIGINS`: the exact Vercel origin, for example `https://your-project.vercel.app` (no trailing slash). If the Vercel hostname is not known yet, set it after step 2 below and redeploy.
5. Deploy and check `https://<render-service>.onrender.com/health` for `{"status":"ok"}`.

### 2. Deploy the frontend to Vercel

1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `frontend` and use the **Vite** framework preset. Vercel reads `frontend/vercel.json` automatically.
3. Add the production environment variable `VITE_API_URL=https://<render-service>.onrender.com` (no trailing slash), then deploy.
4. Copy the production Vercel origin, such as `https://your-project.vercel.app`, into Render's `ALLOWED_ORIGINS` and redeploy the backend. This exact-origin allowlist is required by CORS.
5. Check the deployed homepage, `/api/profile` through the browser, and direct refreshes on `/chat` and `/match`.

### 3. Production environment checklist

- Render backend: `GROQ_API_KEY`, `GROQ_MODEL`, `ALLOWED_ORIGINS`.
- Vercel frontend: `VITE_API_URL`.
- Keep `GROQ_API_KEY` only in Render. Do not add it to Vercel or any `VITE_*` variable.
- Render Blueprint also declares `GROQ_API_KEY`, `GROQ_MODEL`, and `ALLOWED_ORIGINS` as unsynced variables so Render prompts for their values.

The frontend makes a best-effort `GET /health` request when the app loads. It doesn't block the page while the API wakes up.

### 4. Keep the Render free service warm

Render's free web services spin down after 15 minutes without inbound traffic, and the next request can take about a minute to wake the service. Set up a free UptimeRobot HTTP(s) monitor to send a request every 5 minutes:

1. Create an UptimeRobot account and choose **Add New Monitor → HTTP(s)**.
2. Name it `AI Portfolio API`.
3. Set the URL to `https://<render-service>.onrender.com/health`.
4. Select the free plan's **5-minute** interval, add an alert email if wanted, then create the monitor.

This frequent health check usually keeps the service active; it is an external keep-warm workaround, not an uptime guarantee. [Render free service limits](https://render.com/docs/free) and [UptimeRobot monitoring intervals](https://help.uptimerobot.com/en/articles/11360876-what-is-a-monitoring-interval-in-uptimerobot) can change, so confirm current plan behavior before relying on it.

## How to update my profile

Edit `backend/data/profile.json` to update the portfolio. Change personal details, links, and the resume link in the profile fields; add projects to `projects` and skills to the matching list under `skills`. The API validates the file on startup, and the public profile endpoint rereads and validates it on each request. Refresh the homepage after editing to fetch the new values. The AI assistant also reads the latest profile for each request. Set link fields to an empty string or `null` when a link is not available.
