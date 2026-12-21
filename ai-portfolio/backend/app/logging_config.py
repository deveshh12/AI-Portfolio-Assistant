"""Minimal JSON-line logging with an allowlist of safe context fields."""
import json
import logging
from datetime import datetime, timezone
from typing import Any

_SAFE_FIELDS = ("endpoint", "message_count", "job_length", "input_length", "status_code", "reason")


class JsonEventFormatter(logging.Formatter):
    """Emit event name and approved metadata, never request text or credentials."""
    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname.lower(),
            "event": getattr(record, "event", record.getMessage()),
        }
        for field in _SAFE_FIELDS:
            value = getattr(record, field, None)
            if value is not None:
                payload[field] = value
        return json.dumps(payload, ensure_ascii=False)


logger = logging.getLogger("portfolio.api")


def configure_logging() -> None:
    """Install one JSON stream handler for API event logs."""
    if logger.handlers:
        return
    handler = logging.StreamHandler()
    handler.setFormatter(JsonEventFormatter())
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False


def log_event(level: int, event: str, **safe_fields: Any) -> None:
    """Log structured metadata; the formatter ignores non-allowlisted values."""
    logger.log(level, event, extra={"event": event, **safe_fields})
