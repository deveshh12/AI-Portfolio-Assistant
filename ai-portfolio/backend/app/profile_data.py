"""Load and validate the portfolio profile stored on disk."""
import json
from pathlib import Path

from pydantic import ValidationError

from app.models import Profile

PROFILE_PATH = Path(__file__).resolve().parents[1] / "data" / "profile.json"


def load_profile() -> Profile:
    """Read and validate the profile, with a clear error for startup/API callers."""
    try:
        raw_profile = json.loads(PROFILE_PATH.read_text(encoding="utf-8"))
        return Profile.model_validate(raw_profile)
    except (OSError, UnicodeError, json.JSONDecodeError, ValidationError) as exc:
        raise RuntimeError(f"Invalid portfolio profile at {PROFILE_PATH}: {exc}") from exc
