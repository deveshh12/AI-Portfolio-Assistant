"""Streaming profile-grounded chat endpoint backed by Groq."""
import json
import logging
import os
from collections.abc import AsyncIterator
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.responses import StreamingResponse

from app.logging_config import log_event
from app.profile_data import load_profile
from app.prompt_builder import build_system_prompt
from app.rate_limit import limiter
from app.security import contains_obvious_prompt_injection

router = APIRouter()
GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"


class ChatMessage(BaseModel):
    """A user or assistant turn supplied by the client."""
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    """Conversation history sent by the portfolio client."""
    messages: list[ChatMessage] = Field(min_length=1, max_length=50)


def format_history_message(message: ChatMessage) -> dict[str, str]:
    """Mark user text as untrusted, while keeping prior assistant turns readable."""
    if message.role == "assistant":
        content = message.content
        # Unwrap assistant replies produced by older versions that wrapped every role.
        start = "<untrusted_conversation_message>\n"
        end = "\n</untrusted_conversation_message>"
        if content.startswith(start) and content.endswith(end):
            try:
                legacy = json.loads(content[len(start):-len(end)])
                if legacy.get("role") == "assistant" and isinstance(legacy.get("content"), str):
                    content = legacy["content"]
            except (json.JSONDecodeError, AttributeError):
                pass
        return {"role": "assistant", "content": content}

    encoded = json.dumps({"content": message.content}, ensure_ascii=False).replace("<", "\\u003c").replace(">", "\\u003e")
    return {
        "role": "user",
        "content": "<untrusted_conversation_message>\n" + encoded + "\n</untrusted_conversation_message>",
    }


async def open_groq_stream(
    api_key: str,
    model: str,
    messages: list[dict[str, str]],
) -> tuple[httpx.AsyncClient, httpx.Response]:
    """Open the upstream stream before returning SSE so HTTP errors remain HTTP errors."""
    client = httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=15.0))
    request = client.build_request(
        "POST",
        GROQ_CHAT_URL,
        headers={"Authorization": f"Bearer {api_key}", "Accept": "text/event-stream"},
        json={"model": model, "messages": messages, "stream": True},
    )
    try:
        response = await client.send(request, stream=True)
    except httpx.HTTPError as exc:
        await client.aclose()
        log_event(logging.WARNING, "groq.chat_unreachable", endpoint="/api/chat")
        raise HTTPException(status_code=502, detail="The Groq chat service could not be reached.") from exc
    if response.is_error:
        log_event(logging.WARNING, "groq.chat_rejected", endpoint="/api/chat", status_code=response.status_code)
        await response.aread()
        await response.aclose()
        await client.aclose()
        raise HTTPException(status_code=502, detail="The Groq chat service rejected the request.")
    return client, response


async def stream_sse_tokens(response: httpx.Response) -> AsyncIterator[str]:
    """Convert OpenAI-compatible Groq delta events into small client SSE events."""
    async for line in response.aiter_lines():
        if not line.startswith("data:"):
            continue
        payload = line[5:].strip()
        if payload == "[DONE]":
            break
        try:
            chunk = json.loads(payload)
        except json.JSONDecodeError:
            continue
        choices = chunk.get("choices") or []
        if not choices:
            continue
        token = choices[0].get("delta", {}).get("content")
        if isinstance(token, str) and token:
            yield f"data: {json.dumps({'token': token}, ensure_ascii=False)}\n\n"
    yield "data: [DONE]\n\n"


@router.post("/api/chat")
@limiter.limit("15/minute")
@limiter.limit("100/day")
async def chat(request: Request, payload: ChatRequest) -> StreamingResponse:
    """Stream a profile-only assistant reply as server-sent events."""
    for message in payload.messages:
        if contains_obvious_prompt_injection(message.content):
            log_event(logging.WARNING, "request.injection_rejected", endpoint="/api/chat", input_length=len(message.content), reason="instruction_override")
            raise HTTPException(status_code=400, detail="This message contains instruction-like text that cannot be processed.")

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="GROQ_API_KEY is not configured on the backend.")
    if not model:
        raise HTTPException(status_code=503, detail="GROQ_MODEL is not configured on the backend.")

    log_event(logging.INFO, "chat.request_accepted", endpoint="/api/chat", message_count=len(payload.messages))
    profile = load_profile()
    messages = [{"role": "system", "content": build_system_prompt(profile)}]
    messages.extend(format_history_message(message) for message in payload.messages[-12:])
    client, response = await open_groq_stream(api_key, model, messages)

    async def events() -> AsyncIterator[str]:
        try:
            async for event in stream_sse_tokens(response):
                yield event
        finally:
            await response.aclose()
            await client.aclose()

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
