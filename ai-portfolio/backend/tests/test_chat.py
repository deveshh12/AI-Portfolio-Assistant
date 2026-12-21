"""Mocked endpoint tests for profile-grounded SSE chat."""
import json
from collections.abc import AsyncIterator

from fastapi.testclient import TestClient

from app import chat as chat_module
from app.main import app


class MockGroqResponse:
    """Minimal streaming response shape used by the Groq adapter."""
    is_error = False

    async def aiter_lines(self) -> AsyncIterator[str]:
        yield 'data: ' + json.dumps({"choices": [{"delta": {"content": "Hello "}}]})
        yield 'data: ' + json.dumps({"choices": [{"delta": {"content": "there."}}]})
        yield "data: [DONE]"

    async def aclose(self) -> None:
        return None


class MockGroqClient:
    async def aclose(self) -> None:
        return None


def test_chat_streams_tokens_and_trims_history(monkeypatch) -> None:
    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setenv("GROQ_MODEL", "test-model")
    captured: dict[str, object] = {}

    async def fake_open_groq_stream(api_key: str, model: str, messages: list[dict[str, str]]):
        captured["api_key"] = api_key
        captured["model"] = model
        captured["messages"] = messages
        return MockGroqClient(), MockGroqResponse()

    monkeypatch.setattr(chat_module, "open_groq_stream", fake_open_groq_stream)
    history = [
        {"role": "user" if index % 2 == 0 else "assistant", "content": f"turn-{index}"}
        for index in range(14)
    ]

    with TestClient(app) as client:
        response = client.post("/api/chat", json={"messages": history})

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert 'data: {"token": "Hello "}' in response.text
    assert 'data: {"token": "there."}' in response.text
    assert response.text.rstrip().endswith("data: [DONE]")
    assert captured["api_key"] == "test-key"
    assert captured["model"] == "test-model"
    sent_messages = captured["messages"]
    assert isinstance(sent_messages, list)
    assert len(sent_messages) == 13  # One system prompt plus the latest 12 client turns.
    assert sent_messages[0]["role"] == "system"
    history_messages = sent_messages[1:]
    for source, prepared in zip(history[2:], history_messages, strict=True):
        assert prepared["role"] == source["role"]
        if source["role"] == "user":
            assert prepared["content"].startswith("<untrusted_conversation_message>\n")
            decoded = json.loads(prepared["content"].split("\n", 1)[1].rsplit("\n</untrusted_conversation_message>", 1)[0])
            assert decoded["content"] == source["content"]
        else:
            assert prepared["content"] == source["content"]
            assert "<untrusted_conversation_message>" not in prepared["content"]
