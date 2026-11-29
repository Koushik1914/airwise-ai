"""Location search endpoints."""
from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Query, Request, status

from app.core.constants import MAX_QUERY_CHARS
from app.core.security import sanitize_query
from app.services import geocoding

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/locations", tags=["locations"])


@router.get("/search", response_model=list[dict[str, Any]])
async def search_locations(
    request: Request,
    q: str = Query(..., min_length=2, max_length=MAX_QUERY_CHARS, description="Location search query"),
) -> list[dict[str, Any]]:
    """Search for locations by text query or coordinate pair."""
    _ = request
    clean_q = sanitize_query(q)
    try:
        return await geocoding.search_locations(clean_q)
    except Exception as exc:
        logger.error("Location search error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Location search is temporarily unavailable.",
        ) from exc
