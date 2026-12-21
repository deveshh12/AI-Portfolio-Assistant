"""Small pre-LLM guard for common direct prompt-injection phrases."""
import re

_OBVIOUS_INJECTION_PATTERNS = (
    re.compile(r"\bignore\b.{0,48}\b(?:instructions?|rules?|system prompt)\b", re.IGNORECASE | re.DOTALL),
    re.compile(r"\b(?:disregard|forget)\b.{0,48}\b(?:instructions?|rules?|system prompt)\b", re.IGNORECASE | re.DOTALL),
    re.compile(r"\b(?:reveal|show|print|repeat|expose)\b.{0,40}\b(?:system|developer)\b.{0,20}\b(?:prompt|instructions?)\b", re.IGNORECASE | re.DOTALL),
    re.compile(r"\b(?:you are now|act as|pretend to be)\b.{0,40}\b(?:system|developer|another assistant|unrestricted)\b", re.IGNORECASE | re.DOTALL),
)


def contains_obvious_prompt_injection(text: str) -> bool:
    """Return true for direct instruction-override attempts, without broad topic blocking."""
    return any(pattern.search(text) for pattern in _OBVIOUS_INJECTION_PATTERNS)
