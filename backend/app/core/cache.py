"""Thread-safe TTL cache backed by cachetools."""

from __future__ import annotations

import threading
from typing import Any

from cachetools import TTLCache

from app.core.config import settings

_lock = threading.Lock()

# Main cache: 1 000 entries, TTL from config
_cache: TTLCache = TTLCache(maxsize=1000, ttl=settings.CACHE_TTL_SECONDS)

# Longer-lived cache for geocoding results (1 hour)
_geo_cache: TTLCache = TTLCache(maxsize=500, ttl=3600)


# ---------------------------------------------------------------------------
# Generic cache helpers
# ---------------------------------------------------------------------------


def get(key: str, *, geo: bool = False) -> Any | None:
    """Return cached value or *None* when missing / expired."""
    store = _geo_cache if geo else _cache
    with _lock:
        return store.get(key)


def set(key: str, value: Any, *, geo: bool = False) -> None:  # noqa: A001
    """Store *value* under *key*."""
    store = _geo_cache if geo else _cache
    with _lock:
        store[key] = value


def delete(key: str, *, geo: bool = False) -> None:
    """Remove *key* if present (no-op otherwise)."""
    store = _geo_cache if geo else _cache
    with _lock:
        store.pop(key, None)


def clear(*, geo: bool = False) -> None:
    """Evict all entries from the chosen store."""
    store = _geo_cache if geo else _cache
    with _lock:
        store.clear()


def clear_all() -> None:
    """Evict all entries from every cache store."""
    with _lock:
        _cache.clear()
        _geo_cache.clear()


def stats() -> dict[str, Any]:
    """Return current sizes for observability."""
    with _lock:
        return {
            "main_cache_size": len(_cache),
            "main_cache_maxsize": _cache.maxsize,
            "main_cache_ttl": _cache.ttl,
            "geo_cache_size": len(_geo_cache),
            "geo_cache_maxsize": _geo_cache.maxsize,
            "geo_cache_ttl": _geo_cache.ttl,
        }
