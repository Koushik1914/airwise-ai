"""Air quality endpoints."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Query, Request, status

from app.core.constants import MAX_FORECAST_HOURS, MAX_HISTORY_HOURS
from app.core.exceptions import AirQualityUnavailableError
from app.core.security import validate_coordinates
from app.schemas.air_quality import AirQualityData, AirQualityForecast, AirQualityHistory
from app.services import air_quality as aq_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/air-quality", tags=["air-quality"])


@router.get("/current", response_model=AirQualityData)
async def get_current_air_quality(
    request: Request,
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
) -> AirQualityData:
    """Get current air quality conditions for a coordinate."""
    _ = request
    valid_lat, valid_lon = validate_coordinates(lat, lon)
    try:
        return await aq_service.get_current_conditions(valid_lat, valid_lon)
    except AirQualityUnavailableError as exc:
        logger.error("Air quality service error: %s", exc.message)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Air quality data is temporarily unavailable.",
        ) from exc


@router.get("/forecast", response_model=AirQualityForecast)
async def get_air_quality_forecast(
    request: Request,
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
    hours: int = Query(24, ge=1, le=MAX_FORECAST_HOURS, description="Forecast hours (1–96)"),
) -> AirQualityForecast:
    """Get hourly air quality forecast for a coordinate."""
    _ = request
    valid_lat, valid_lon = validate_coordinates(lat, lon)
    try:
        return await aq_service.get_forecast(valid_lat, valid_lon, hours=hours)
    except AirQualityUnavailableError as exc:
        logger.error("Air quality forecast error: %s", exc.message)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Air quality forecast is temporarily unavailable.",
        ) from exc


@router.get("/history", response_model=AirQualityHistory)
async def get_air_quality_history(
    request: Request,
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
    hours: int = Query(24, ge=1, le=MAX_HISTORY_HOURS, description="History hours (1–168)"),
) -> AirQualityHistory:
    """Get recent hourly air quality history for a coordinate."""
    _ = request
    valid_lat, valid_lon = validate_coordinates(lat, lon)
    return await aq_service.get_history(valid_lat, valid_lon, hours=hours)
