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
