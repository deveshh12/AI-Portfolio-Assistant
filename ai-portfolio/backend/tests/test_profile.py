"""API tests for the public portfolio profile."""
import json

from fastapi.testclient import TestClient

from app.main import app
from app.profile_data import load_profile
from app import profile_data


def test_get_profile_returns_public_fields_and_hides_unknown_topics() -> None:
    with TestClient(app) as client:
        response = client.get("/api/profile")

    assert response.status_code == 200
    payload = response.json()
    profile = load_profile()
    assert payload["name"] == profile.name
    assert payload["projects"] == [project.model_dump() for project in profile.projects]
    assert payload["resume_url"] == profile.resume_url
    assert "unknown_topics" not in payload


def test_get_profile_reads_updates_without_restarting_backend(monkeypatch, tmp_path) -> None:
    profile_path = tmp_path / "profile.json"
    data = load_profile().model_dump()
    data["location"] = "Initial Location"
    profile_path.write_text(json.dumps(data), encoding="utf-8")
    monkeypatch.setattr(profile_data, "PROFILE_PATH", profile_path)

    with TestClient(app) as client:
        before = client.get("/api/profile")
        data["location"] = "India"
        profile_path.write_text(json.dumps(data), encoding="utf-8")
        after = client.get("/api/profile")

    assert before.json()["location"] == "Initial Location"
    assert after.json()["location"] == "India"
