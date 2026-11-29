"""Daily routine generation endpoint."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field

from app.core.security import validate_coordinates
from app.schemas.recommendations import DailyRoutine
from app.schemas.user import UserProfile
from app.services import context_service, gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/routine", tags=["routine"])


class RoutineRequest(BaseModel):
    profile: UserProfile
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    forecast_hours: int = Field(24, ge=1, le=48)


@router.post("/generate", response_model=DailyRoutine)
async def generate_routine(request: Request, body: RoutineRequest) -> DailyRoutine:
    """Generate a personalized daily routine grounded in live air quality and forecast data."""
    _ = request
    lat, lon = validate_coordinates(body.latitude, body.longitude)
    aq_dict = await context_service.get_optional_air_quality_context(lat, lon, body.profile.city)
    forecast_dict = await context_service.get_optional_forecast_context(lat, lon, body.forecast_hours)

    try:
        return await gemini_service.generate_daily_routine(
            profile=body.profile,
            air_quality=aq_dict,
            forecast=forecast_dict,
        )
    except Exception as exc:
        logger.error("Unexpected routine generation error: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred.",
        ) from exc
