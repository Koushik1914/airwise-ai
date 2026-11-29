"""Daily routine generation endpoint."""
from __future__ import annotations

import logging

from fastapi import APIRouter

from app.core.exceptions import GeminiServiceError
from app.core.security import validate_coordinates
from app.schemas.recommendations import DailyRoutine, RoutineRequest
from app.services import context_service, gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/routine", tags=["routine"])


@router.post("/generate", response_model=DailyRoutine)
async def generate_routine(body: RoutineRequest) -> DailyRoutine:
    """Generate a personalized daily routine grounded in live air quality and forecast data."""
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
        logger.error("Routine generation endpoint error: %s", exc, exc_info=True)
        raise GeminiServiceError("Routine generation is temporarily unavailable.") from exc
