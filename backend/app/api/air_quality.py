"""Air quality endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.core.constants import MAX_FORECAST_HOURS, MAX_HISTORY_HOURS
from app.core.security import validate_coordinates
from app.schemas.air_quality import AirQualityData, AirQualityForecast, AirQualityHistory
from app.services import air_quality as aq_service

router = APIRouter(prefix="/air-quality", tags=["air-quality"])


@router.get("/current", response_model=AirQualityData)
async def get_current_air_quality(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
) -> AirQualityData:
    """Get current air quality conditions for a coordinate."""
    valid_lat, valid_lon = validate_coordinates(lat, lon)
    return await aq_service.get_current_conditions(valid_lat, valid_lon)


@router.get("/forecast", response_model=AirQualityForecast)
async def get_air_quality_forecast(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
    hours: int = Query(24, ge=1, le=MAX_FORECAST_HOURS, description="Forecast hours (1–96)"),
) -> AirQualityForecast:
    """Get hourly air quality forecast for a coordinate."""
    valid_lat, valid_lon = validate_coordinates(lat, lon)
    return await aq_service.get_forecast(valid_lat, valid_lon, hours=hours)


@router.get("/history", response_model=AirQualityHistory)
async def get_air_quality_history(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
    hours: int = Query(24, ge=1, le=MAX_HISTORY_HOURS, description="History hours (1–168)"),
) -> AirQualityHistory:
    """Get recent hourly air quality history for a coordinate."""
    valid_lat, valid_lon = validate_coordinates(lat, lon)
    return await aq_service.get_history(valid_lat, valid_lon, hours=hours)
