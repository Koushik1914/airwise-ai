"""Shared pytest fixtures for AirWise AI backend tests."""
from __future__ import annotations

import pytest

from app.core import cache as cache_module
from app.main import limiter


@pytest.fixture(autouse=True)
def reset_state_between_tests() -> None:
    """Isolate in-memory TTL caches and rate-limiter buckets between test cases."""
    cache_module.clear_all()
    limiter.reset()
