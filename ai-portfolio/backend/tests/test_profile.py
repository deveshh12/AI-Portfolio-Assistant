"""API tests for the public portfolio profile."""
from fastapi.testclient import TestClient

from app.main import app


def test_get_profile_returns_public_fields_and_hides_unknown_topics() -> None:
    with TestClient(app) as client:
        response = client.get("/api/profile")

    assert response.status_code == 200
    payload = response.json()
    assert payload["name"] == "Devesh Sharma"
    assert payload["projects"][0]["id"] == "ledgerly"
    assert "unknown_topics" not in payload
