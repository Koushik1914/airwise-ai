"""Indoor air quality recommendations endpoint."""
from __future__ import annotations

import logging

from fastapi import APIRouter

from app.core.exceptions import GeminiServiceError
from app.core.security import validate_coordinates
from app.schemas.recommendations import IndoorRecommendation, IndoorRequest
from app.services import context_service, gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/indoor", tags=["indoor"])


@router.post("/recommendations", response_model=list[IndoorRecommendation])
async def get_indoor_recommendations(body: IndoorRequest) -> list[IndoorRecommendation]:
    """Get indoor air quality improvement recommendations."""
    lat, lon = validate_coordinates(body.latitude, body.longitude)
    aq_dict = await context_service.get_optional_air_quality_context(lat, lon, body.profile.city)

    try:
        return await gemini_service.generate_indoor_recommendations(
            profile=body.profile,
            air_quality=aq_dict,
        )
    except Exception as exc:
        logger.error("Indoor recommendations endpoint error: %s", exc, exc_info=True)
        raise GeminiServiceError("Indoor recommendations are temporarily unavailable.") from exc
