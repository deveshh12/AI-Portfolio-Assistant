"""Application entry point for the portfolio API."""
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.chat import router as chat_router
from app.matching import router as matching_router
from app.models import PublicProfile
from app.profile_data import load_profile

load_dotenv()
@asynccontextmanager
async def lifespan(application: FastAPI):
    """Validate profile data before accepting requests."""
    application.state.profile = load_profile()
    yield


app = FastAPI(title="AI Portfolio API", version="0.1.0", lifespan=lifespan)
origins = [origin.strip() for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(chat_router)
app.include_router(matching_router)


@app.get("/health")
async def health() -> dict[str, str]:
    """Report that the API process is available."""
    return {"status": "ok"}


@app.get("/api/profile", response_model=PublicProfile)
async def get_profile() -> PublicProfile:
    """Return profile content while keeping AI-only unknown-topic guidance private."""
    return PublicProfile.model_validate(app.state.profile.model_dump(exclude={"unknown_topics"}))
