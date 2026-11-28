"""Daily routine generation endpoint."""
from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.security import validate_coordinates
from app.schemas.recommendations import DailyRoutine
from app.schemas.user import UserProfile
from app.services import air_quality as aq_service
from app.services import gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/routine", tags=["routine"])


class RoutineRequest(BaseModel):
    profile: UserProfile
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    forecast_hours: int = Field(24, ge=1, le=48)


@router.post("/generate", response_model=DailyRoutine)
async def generate_routine(request: Request, body: RoutineRequest) -> DailyRoutine:
    """Generate a personalised daily routine based on air quality forecast."""
    lat, lon = validate_coordinates(body.latitude, body.longitude)

    aq_dict: dict[str, Any] = {
        "location_name": body.profile.city,
        "overall_aqi": None,
        "overall_category": "Live AQI unavailable (forecast-based windows cannot be confirmed)",
    }
    forecast_dict: dict[str, Any] = {"forecast_hours": []}

    try:
        aq_data = await aq_service.get_current_conditions(lat, lon, settings.GOOGLE_MAPS_API_KEY)
        aq_dict = aq_data.model_dump()
    except RuntimeError as exc:
        logger.warning("Air quality unavailable during routine generation: %s", exc)

    try:
        forecast = await aq_service.get_forecast(
            lat, lon, settings.GOOGLE_MAPS_API_KEY, hours=body.forecast_hours
        )
        forecast_dict = forecast.model_dump()
    except RuntimeError as exc:
        logger.warning("Forecast unavailable during routine generation: %s", exc)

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
