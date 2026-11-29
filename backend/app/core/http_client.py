"""Shared asynchronous HTTP client lifecycle management."""
from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx

from app.core.constants import DEFAULT_HTTP_TIMEOUT_SECONDS

_shared_client: httpx.AsyncClient | None = None


async def init_http_client() -> httpx.AsyncClient:
    """Create the shared pooled AsyncClient on application startup."""
    global _shared_client
    if _shared_client is None or _shared_client.is_closed:
        _shared_client = httpx.AsyncClient(
            timeout=DEFAULT_HTTP_TIMEOUT_SECONDS,
            limits=httpx.Limits(max_connections=50, max_keepalive_connections=20),
        )
    return _shared_client


async def close_http_client() -> None:
    """Gracefully close the shared AsyncClient on application shutdown."""
    global _shared_client
    if _shared_client is not None and not _shared_client.is_closed:
        await _shared_client.aclose()
    _shared_client = None


@asynccontextmanager
async def get_http_client() -> AsyncIterator[httpx.AsyncClient]:
    """
    Yield the shared lifespan HTTP client when active, or fall back to an isolated
    short-lived client when called outside FastAPI lifespan (e.g., unit tests or serverless).
    """
    if _shared_client is not None and not _shared_client.is_closed:
        yield _shared_client
        return

    async with httpx.AsyncClient(timeout=DEFAULT_HTTP_TIMEOUT_SECONDS) as client:
        yield client
