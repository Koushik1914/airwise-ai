"""Indoor air quality recommendations endpoint."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field

from app.core.security import validate_coordinates
from app.schemas.recommendations import IndoorRecommendation
from app.schemas.user import UserProfile
from app.services import context_service, gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/indoor", tags=["indoor"])


class IndoorRequest(BaseModel):
    profile: UserProfile
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


@router.post("/recommendations", response_model=list[IndoorRecommendation])
async def get_indoor_recommendations(
    request: Request,
    body: IndoorRequest,
) -> list[IndoorRecommendation]:
    """Get indoor air quality improvement recommendations."""
    _ = request
    lat, lon = validate_coordinates(body.latitude, body.longitude)
    aq_dict = await context_service.get_optional_air_quality_context(lat, lon, body.profile.city)

    try:
        return await gemini_service.generate_indoor_recommendations(
            profile=body.profile,
            air_quality=aq_dict,
        )
    except Exception as exc:
        logger.error("Unexpected indoor recommendations error: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred.",
        ) from exc
