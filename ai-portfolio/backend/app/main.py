"""Application entry point for the portfolio API."""
import os
import logging
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from slowapi.errors import RateLimitExceeded
from starlette.responses import JSONResponse

from app.chat import router as chat_router
from app.logging_config import configure_logging, log_event
from app.matching import router as matching_router
from app.models import PublicProfile
from app.profile_data import load_profile
from app.rate_limit import limiter

load_dotenv()
configure_logging()


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Validate profile data before accepting requests."""
    application.state.profile = load_profile()
    yield


app = FastAPI(title="AI Portfolio API", version="0.1.0", lifespan=lifespan)
app.state.limiter = limiter
origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "").split(",")
    if origin.strip() and origin.strip() != "*"
]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(chat_router)
app.include_router(matching_router)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Return a clean validation response without reflecting submitted content."""
    log_event(logging.INFO, "request.validation_failed", endpoint=request.url.path, reason="invalid_request")
    return JSONResponse(status_code=422, content={"detail": "Request validation failed. Check the request fields and length limits."})


@app.exception_handler(HTTPException)
async def http_error_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """Keep API errors in a consistent JSON shape."""
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail}, headers=exc.headers)


@app.exception_handler(RateLimitExceeded)
async def rate_limit_error_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """Return a concise rate-limit error without exposing internal rule details."""
    log_event(logging.WARNING, "request.rate_limited", endpoint=request.url.path, status_code=429)
    return JSONResponse(status_code=429, content={"detail": "Too many requests. Please try again later."})


@app.exception_handler(Exception)
async def internal_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return a generic JSON failure and log no user content or exception text."""
    log_event(logging.ERROR, "request.internal_error", endpoint=request.url.path, reason="unhandled_exception", status_code=500)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


@app.get("/health")
async def health() -> dict[str, str]:
    """Report that the API process is available."""
    return {"status": "ok"}


@app.get("/api/profile", response_model=PublicProfile)
async def get_profile() -> PublicProfile:
    """Return the latest validated profile while keeping AI-only guidance private."""
    profile = load_profile()
    return PublicProfile.model_validate(profile.model_dump(exclude={"unknown_topics"}))
