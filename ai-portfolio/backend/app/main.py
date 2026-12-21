"""Application entry point for the portfolio API."""
import json
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from app.models import Profile, PublicProfile

load_dotenv()
PROFILE_PATH = Path(__file__).resolve().parents[1] / "data" / "profile.json"


def load_profile() -> Profile:
    """Read and validate the profile, with a clear startup failure on bad data."""
    try:
        raw_profile = json.loads(PROFILE_PATH.read_text(encoding="utf-8"))
        return Profile.model_validate(raw_profile)
    except (OSError, json.JSONDecodeError, ValidationError) as exc:
        raise RuntimeError(f"Invalid portfolio profile at {PROFILE_PATH}: {exc}") from exc


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Validate profile data before accepting requests."""
    application.state.profile = load_profile()
    yield


app = FastAPI(title="AI Portfolio API", version="0.1.0", lifespan=lifespan)
origins = [origin.strip() for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
async def health() -> dict[str, str]:
    """Report that the API process is available."""
    return {"status": "ok"}


@app.get("/api/profile", response_model=PublicProfile)
async def get_profile() -> PublicProfile:
    """Return profile content while keeping AI-only unknown-topic guidance private."""
    return PublicProfile.model_validate(app.state.profile.model_dump(exclude={"unknown_topics"}))
