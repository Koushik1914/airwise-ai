"""Pydantic schemas for air quality data."""

from __future__ import annotations

from pydantic import BaseModel


class PollutantInfo(BaseModel):
    code: str
    display_name: str
    full_name: str
    concentration: float | None = None
    unit: str = "µg/m³"
    aqi: int | None = None
    category: str | None = None
    dominant_pollutant: bool = False


class AirQualityIndex(BaseModel):
    code: str
    display_name: str
    aqi: int | None = None
    aqi_display: str | None = None
    color: dict[str, float] | None = None
    category: str | None = None
    dominant_pollutant: str | None = None


class AirQualityData(BaseModel):
    location_name: str
    latitude: float
    longitude: float
    date_time: str
    indexes: list[AirQualityIndex]
    pollutants: list[PollutantInfo]
    health_recommendations: dict[str, str] | None = None
    dominant_pollutant: str | None = None
    overall_aqi: int | None = None
    overall_category: str | None = None
    data_source: str = "Open-Meteo Air Quality API (CAMS modeled estimate)"
    is_estimate: bool = True


class ForecastHour(BaseModel):
    date_time: str
    indexes: list[AirQualityIndex]
    pollutants: list[PollutantInfo]
    dominant_pollutant: str | None = None


class AirQualityForecast(BaseModel):
    location_name: str
    latitude: float
    longitude: float
    forecast_hours: list[ForecastHour]
    data_source: str = "Open-Meteo Air Quality API (CAMS modeled estimate)"


class HealthResponse(BaseModel):
    status: str
    version: str
    timestamp: str


class LocationResult(BaseModel):
    place_id: str
    name: str
    formatted_address: str
    latitude: float
    longitude: float
    types: list[str] = []


class AirQualityHistory(BaseModel):
    location_name: str
    latitude: float
    longitude: float
    hours: list[ForecastHour]
    data_source: str = "Open-Meteo Air Quality API (CAMS modeled estimate)"
    available: bool = True
    limitation_note: str | None = None
