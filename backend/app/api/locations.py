"""Location search endpoints."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Query, status

from app.core.constants import MAX_QUERY_CHARS
from app.core.security import sanitize_query
from app.schemas.air_quality import LocationResult
from app.services import geocoding

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/locations", tags=["locations"])


@router.get("/search", response_model=list[LocationResult])
async def search_locations(
    q: str = Query(..., min_length=2, max_length=MAX_QUERY_CHARS, description="Location search query"),
) -> list[LocationResult]:
    """Search for locations by text query or coordinate pair."""
    clean_q = sanitize_query(q)
    try:
        results = await geocoding.search_locations(clean_q)
        return [LocationResult(**item) for item in results]
    except Exception as exc:
        logger.error("Location search error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Location search is temporarily unavailable.",
        ) from exc
