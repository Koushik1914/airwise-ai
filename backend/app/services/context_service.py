"""Shared environmental context loader for Gemini-powered endpoints."""
from __future__ import annotations

import logging
from typing import Any

from app.core.exceptions import AirQualityUnavailableError
from app.services import air_quality as aq_service

logger = logging.getLogger(__name__)


async def get_optional_air_quality_context(lat: float, lon: float, city_name: str) -> dict[str, Any]:
    """Fetch live air quality context, degrading to an explicit unavailable payload on failure."""
    try:
        aq_data = await aq_service.get_current_conditions(lat, lon)
        return aq_data.model_dump()
    except AirQualityUnavailableError as exc:
        logger.warning("Air quality context unavailable for %s: %s", city_name, exc.message)
        return {
            "location_name": city_name,
            "overall_aqi": None,
            "overall_category": "Live outdoor AQI unavailable",
        }


async def get_optional_forecast_context(lat: float, lon: float, hours: int) -> dict[str, Any]:
    """Fetch hourly forecast context, returning empty forecast_hours if unavailable."""
    try:
        forecast = await aq_service.get_forecast(lat, lon, hours=hours)
        return forecast.model_dump()
    except AirQualityUnavailableError as exc:
        logger.warning("Forecast context unavailable: %s", exc.message)
        return {"forecast_hours": []}
