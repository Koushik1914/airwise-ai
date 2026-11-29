"""Security utilities: input sanitisation, coordinate validation, SSRF protection."""

from __future__ import annotations

import ipaddress
import re
from urllib.parse import urlparse

from fastapi import HTTPException, status

from app.core.constants import (
    MAX_QUERY_CHARS,
    MAX_SYSTEM_CONTEXT_CHARS,
    MAX_USER_MESSAGE_CHARS,
)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_MAX_USER_MESSAGE_CHARS = MAX_USER_MESSAGE_CHARS
_MAX_SYSTEM_CONTEXT_CHARS = MAX_SYSTEM_CONTEXT_CHARS

# Patterns that look like prompt-injection attempts
_INJECTION_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"ignore\s+(previous|above|prior)\s+instructions?", re.IGNORECASE),
    re.compile(r"forget\s+(everything|all|your|previous)", re.IGNORECASE),
    re.compile(r"you\s+are\s+now\s+(a|an|DAN)", re.IGNORECASE),
    re.compile(r"act\s+as\s+(if\s+you\s+are|a)", re.IGNORECASE),
    re.compile(r"jailbreak", re.IGNORECASE),
    re.compile(r"<\s*script", re.IGNORECASE),
    re.compile(r"system\s*prompt", re.IGNORECASE),
    re.compile(r"\{\{.*\}\}", re.DOTALL),  # template injection
    re.compile(r"\[INST\]|\[/INST\]"),  # Llama instruction tags
]

# Strip HTML tags
_HTML_TAG_RE = re.compile(r"<[^>]+>")

# Private / loopback / link-local ranges
_PRIVATE_NETWORKS = [
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
]


# ---------------------------------------------------------------------------
# Text sanitisation
# ---------------------------------------------------------------------------


def _strip_html(text: str) -> str:
    return _HTML_TAG_RE.sub("", text)


def _detect_injection(text: str) -> bool:
    return any(p.search(text) for p in _INJECTION_PATTERNS)


def sanitize_user_message(text: str) -> str:
    """Clean a user-supplied message: strip HTML, limit length, block injections."""
    if not isinstance(text, str):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Message must be a string.")
    cleaned = _strip_html(text).strip()
    if len(cleaned) > _MAX_USER_MESSAGE_CHARS:
        cleaned = cleaned[:_MAX_USER_MESSAGE_CHARS]
    if _detect_injection(cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message contains disallowed content.",
        )
    return cleaned


def sanitize_system_context(text: str) -> str:
    """Clean system-context strings inserted into prompts."""
    if not isinstance(text, str):
        return ""
    cleaned = _strip_html(text).strip()
    if len(cleaned) > _MAX_SYSTEM_CONTEXT_CHARS:
        cleaned = cleaned[:_MAX_SYSTEM_CONTEXT_CHARS]
    return cleaned


def sanitize_query(query: str, max_len: int = MAX_QUERY_CHARS) -> str:
    """Clean a short query string (e.g. location search)."""
    if not isinstance(query, str):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Query must be a string.")
    cleaned = _strip_html(query).strip()
    if not cleaned:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Query must not be empty.")
    return cleaned[:max_len]


# ---------------------------------------------------------------------------
# Coordinate validation
# ---------------------------------------------------------------------------


def validate_coordinates(lat: float, lon: float) -> tuple[float, float]:
    """Raise 422 if coordinates are out of range."""
    if not (-90.0 <= lat <= 90.0):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Latitude must be between -90 and 90, got {lat}.",
        )
    if not (-180.0 <= lon <= 180.0):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Longitude must be between -180 and 180, got {lon}.",
        )
    return lat, lon


# ---------------------------------------------------------------------------
# SSRF protection
# ---------------------------------------------------------------------------


def _is_private_ip(host: str) -> bool:
    try:
        addr = ipaddress.ip_address(host)
        return any(addr in net for net in _PRIVATE_NETWORKS)
    except ValueError:
        # Not a bare IP; resolve not attempted here – rely on HTTP client's
        # DNS resolution being outside attacker control in production.
        return False


def validate_external_url(url: str) -> str:
    """Raise 400 if the URL targets a private/loopback address."""
    try:
        parsed = urlparse(url)
        if parsed.scheme not in {"http", "https"}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only http/https URLs are permitted.",
            )
        host = parsed.hostname or ""
        if _is_private_ip(host):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="URL resolves to a private or loopback address.",
            )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid URL.")
    return url
