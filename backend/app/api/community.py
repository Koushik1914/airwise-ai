"""Community recommendations endpoint."""
from __future__ import annotations

import logging

from fastapi import APIRouter

from app.core.exceptions import GeminiServiceError
from app.core.security import sanitize_query, validate_coordinates
from app.schemas.recommendations import CommunityRequest, Recommendation
from app.services import context_service, gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/community", tags=["community"])


@router.post("/recommendations", response_model=list[Recommendation])
async def get_community_recommendations(body: CommunityRequest) -> list[Recommendation]:
    """Get community-level air quality improvement recommendations."""
    lat, lon = validate_coordinates(body.latitude, body.longitude)
    community_type = sanitize_query(body.community_type, max_len=50)
    aq_dict = await context_service.get_optional_air_quality_context(lat, lon, body.profile.city)

    try:
        return await gemini_service.generate_community_actions(
            profile=body.profile,
            air_quality=aq_dict,
            community_type=community_type,
        )
    except Exception as exc:
        logger.error("Community recommendations endpoint error: %s", exc, exc_info=True)
        raise GeminiServiceError("Community recommendations are temporarily unavailable.") from exc
