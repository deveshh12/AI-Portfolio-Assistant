"""Evidence-based job description matching backed by Groq JSON mode."""
import os
import logging
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, ValidationError
from starlette.responses import Response

from app.profile_data import load_profile
from app.prompt_builder import build_match_messages
from app.logging_config import log_event
from app.rate_limit import limiter
from app.security import contains_obvious_prompt_injection

router = APIRouter()
GROQ_MATCH_URL = "https://api.groq.com/openai/v1/chat/completions"


class MatchRequest(BaseModel):
    """Job description provided for candidate matching."""
    job_description: str = Field(min_length=1, max_length=8000)


class MatchedSkill(BaseModel):
    skill: str = Field(min_length=1)
    evidence: str = Field(min_length=1)


class MissingSkill(BaseModel):
    skill: str = Field(min_length=1)
    importance: Literal["High", "Medium", "Low"]


class MatchResponse(BaseModel):
    """Validated public result returned by the match endpoint."""
    role_title: str = Field(min_length=1)
    overall_score: int = Field(ge=0, le=100)
    verdict: Literal["Strong", "Good", "Partial", "Weak"]
    matched_skills: list[MatchedSkill]
    missing_skills: list[MissingSkill]
    strengths: list[str]
    gaps: list[str] = Field(min_length=1)
    honest_summary: str = Field(min_length=1)
    suggested_questions: list[str]


async def request_groq_match(api_key: str, model: str, messages: list[dict[str, str]]) -> str:
    """Request a single non-streaming JSON-mode response from Groq."""
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=15.0)) as client:
            response = await client.post(
                GROQ_MATCH_URL,
                headers={"Authorization": f"Bearer {api_key}", "Accept": "application/json"},
                json={
                    "model": model,
                    "messages": messages,
                    "stream": False,
                    "temperature": 0,
                    "response_format": {"type": "json_object"},
                },
            )
            response.raise_for_status()
            body = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        log_event(logging.WARNING, "groq.match_unreachable", endpoint="/api/match")
        raise HTTPException(status_code=502, detail="The Groq matching service could not complete the request.") from exc
    try:
        content = body["choices"][0]["message"]["content"]
        if not isinstance(content, str):
            raise TypeError("Groq message content is not text")
        return content
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="The Groq matching service returned an unexpected response.") from exc


async def generate_match(messages: list[dict[str, str]], api_key: str, model: str) -> MatchResponse:
    """Validate JSON mode output and retry once when JSON or its schema is invalid."""
    last_error: Exception | None = None
    retry_messages = messages
    for attempt in range(2):
        raw_response = await request_groq_match(api_key, model, retry_messages)
        try:
            return MatchResponse.model_validate_json(raw_response)
        except (ValidationError, ValueError, TypeError) as exc:
            last_error = exc
            if attempt == 0:
                retry_messages = [
                    *messages,
                    {
                        "role": "user",
                        "content": "Your previous attempt did not satisfy the required JSON schema. Return a corrected, valid JSON object only, with all required fields and no Markdown fences.",
                    },
                ]
    raise HTTPException(status_code=502, detail="The matching model returned invalid structured data after one retry.") from last_error


@router.post("/api/match", response_model=MatchResponse)
@limiter.limit("15/minute")
@limiter.limit("100/day")
async def match_job(request: Request, response: Response, payload: MatchRequest) -> MatchResponse:
    """Compare a job description with evidence in the current portfolio profile."""
    if contains_obvious_prompt_injection(payload.job_description):
        log_event(logging.WARNING, "request.injection_rejected", endpoint="/api/match", input_length=len(payload.job_description), reason="instruction_override")
        raise HTTPException(status_code=400, detail="This job description contains instruction-like text that cannot be processed.")

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="GROQ_API_KEY is not configured on the backend.")
    if not model:
        raise HTTPException(status_code=503, detail="GROQ_MODEL is not configured on the backend.")
    log_event(logging.INFO, "match.request_accepted", endpoint="/api/match", job_length=len(payload.job_description))
    messages = build_match_messages(load_profile(), payload.job_description)
    return await generate_match(messages, api_key, model)
