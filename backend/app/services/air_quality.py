"""Air Quality service using Google Air Quality API."""

from __future__ import annotations

import logging
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx

from app.core import cache as cache_module
from app.schemas.air_quality import (
    AirQualityData,
    AirQualityForecast,
    AirQualityHistory,
    AirQualityIndex,
    ForecastHour,
    PollutantInfo,
)

logger = logging.getLogger(__name__)

_BASE_URL = "https://airquality.googleapis.com/v1"
_TIMEOUT = 15.0


def _parse_index(raw: dict[str, Any]) -> AirQualityIndex:
    color = raw.get("color")
    return AirQualityIndex(
        code=raw.get("code", ""),
        display_name=raw.get("displayName", ""),
        aqi=raw.get("aqi"),
        aqi_display=raw.get("aqiDisplay"),
        color=color,
        category=raw.get("category"),
        dominant_pollutant=raw.get("dominantPollutant"),
    )


def _parse_pollutant(raw: dict[str, Any]) -> PollutantInfo:
    conc = raw.get("concentration", {})
    sub_index = raw.get("subIndex", {})
    return PollutantInfo(
        code=raw.get("code", ""),
        display_name=raw.get("displayName", ""),
        full_name=raw.get("fullName", raw.get("displayName", "")),
        concentration=conc.get("value") if conc else None,
        unit=conc.get("units", "µg/m³") if conc else "µg/m³",
        aqi=sub_index.get("aqi") if sub_index else None,
        category=sub_index.get("category") if sub_index else None,
        dominant_pollutant=False,
    )


def _choose_primary_index(indexes: list[AirQualityIndex]) -> AirQualityIndex | None:
    """Prefer CPCB (India), then universal_aqi."""
    for idx in indexes:
        if idx.code == "ind_cpcb":
            return idx
    for idx in indexes:
        if idx.code == "uaqi":
            return idx
    return indexes[0] if indexes else None


def _location_cache_key(lat: float, lon: float, kind: str) -> str:
    return f"aq:{kind}:{round(lat, 4)}:{round(lon, 4)}"


async def get_current_conditions(lat: float, lon: float, api_key: str) -> AirQualityData:
    """Fetch current air quality from Google Air Quality API."""
    cache_key = _location_cache_key(lat, lon, "current")
    cached = cache_module.get(cache_key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    url = f"{_BASE_URL}/currentConditions:lookup"
    payload: dict[str, Any] = {
        "location": {"latitude": lat, "longitude": lon},
        "extraComputations": [
            "HEALTH_RECOMMENDATIONS",
            "DOMINANT_POLLUTANT_CONCENTRATION",
            "POLLUTANT_ADDITIONAL_INFO",
        ],
        "universalAqi": True,
    }

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(
                url,
                json=payload,
                params={"key": api_key},
            )
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Air Quality API HTTP error: %s", exc.response.status_code)
        raise RuntimeError(f"Air Quality API error: {exc.response.status_code}") from exc
    except Exception as exc:
        logger.error("Air Quality API unexpected error: %s", exc)
        raise RuntimeError("Failed to fetch air quality data.") from exc

    indexes = [_parse_index(i) for i in data.get("indexes", [])]
    pollutants = [_parse_pollutant(p) for p in data.get("pollutants", [])]
    primary = _choose_primary_index(indexes)

    dominant_code = primary.dominant_pollutant if primary else None
    for p in pollutants:
        if p.code == dominant_code:
            p.dominant_pollutant = True

    health_recs: dict[str, str] | None = None
    raw_recs = data.get("healthRecommendations")
    if raw_recs and isinstance(raw_recs, dict):
        health_recs = {k: str(v) for k, v in raw_recs.items()}

    dt = data.get("dateTime", datetime.now(tz=UTC).isoformat())

    result = AirQualityData(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        date_time=dt,
        indexes=indexes,
        pollutants=pollutants,
        health_recommendations=health_recs,
        dominant_pollutant=dominant_code,
        overall_aqi=primary.aqi if primary else None,
        overall_category=primary.category if primary else None,
    )
    cache_module.set(cache_key, result)
    return result


async def get_forecast(
    lat: float,
    lon: float,
    api_key: str,
    hours: int = 24,
) -> AirQualityForecast:
    """Fetch hourly air quality forecast from Google Air Quality API."""
    hours = max(1, min(hours, 96))
    cache_key = _location_cache_key(lat, lon, f"forecast:{hours}")
    cached = cache_module.get(cache_key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    now = datetime.now(tz=UTC)
    end = now + timedelta(hours=hours)
    url = f"{_BASE_URL}/forecast:lookup"
    payload: dict[str, Any] = {
        "location": {"latitude": lat, "longitude": lon},
        "period": {
            "startTime": now.isoformat().replace("+00:00", "Z"),
            "endTime": end.isoformat().replace("+00:00", "Z"),
        },
        "extraComputations": [
            "HEALTH_RECOMMENDATIONS",
            "DOMINANT_POLLUTANT_CONCENTRATION",
        ],
        "universalAqi": True,
        "pageSize": hours,
    }

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(
                url,
                json=payload,
                params={"key": api_key},
            )
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Air Quality Forecast API HTTP error: %s", exc.response.status_code)
        raise RuntimeError(f"Air Quality Forecast API error: {exc.response.status_code}") from exc
    except Exception as exc:
        logger.error("Air Quality Forecast API unexpected error: %s", exc)
        raise RuntimeError("Failed to fetch air quality forecast.") from exc

    forecast_hours: list[ForecastHour] = []
    for hour_data in data.get("hourlyForecasts", []):
        h_indexes = [_parse_index(i) for i in hour_data.get("indexes", [])]
        h_pollutants = [_parse_pollutant(p) for p in hour_data.get("pollutants", [])]
        primary = _choose_primary_index(h_indexes)
        forecast_hours.append(
            ForecastHour(
                date_time=hour_data.get("dateTime", ""),
                indexes=h_indexes,
                pollutants=h_pollutants,
                dominant_pollutant=primary.dominant_pollutant if primary else None,
            )
        )

    result = AirQualityForecast(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        forecast_hours=forecast_hours,
    )
    cache_module.set(cache_key, result)
    return result


async def get_history(
    lat: float,
    lon: float,
    api_key: str,
    hours: int = 24,
) -> AirQualityHistory:
    """Fetch recent hourly air quality history, degrading gracefully if unavailable."""
    hours = max(1, min(hours, 720))
    cache_key = _location_cache_key(lat, lon, f"history:{hours}")
    cached = cache_module.get(cache_key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    url = f"{_BASE_URL}/history:lookup"
    payload: dict[str, Any] = {
        "location": {"latitude": lat, "longitude": lon},
        "hours": hours,
        "extraComputations": ["DOMINANT_POLLUTANT_CONCENTRATION"],
        "universalAqi": True,
        "pageSize": min(hours, 24),
    }

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(
                url,
                json=payload,
                params={"key": api_key},
            )
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPStatusError as exc:
        logger.warning("Air Quality History API HTTP error: %s", exc.response.status_code)
        return AirQualityHistory(
            location_name=f"{round(lat, 4)}, {round(lon, 4)}",
            latitude=lat,
            longitude=lon,
            hours=[],
            available=False,
            limitation_note=(
                f"Historical air quality endpoint returned HTTP {exc.response.status_code}. "
                "Ensure billing and Google Air Quality API access are active on your project."
            ),
        )
    except Exception as exc:
        logger.warning("Air Quality History API unexpected error: %s", exc)
        return AirQualityHistory(
            location_name=f"{round(lat, 4)}, {round(lon, 4)}",
            latitude=lat,
            longitude=lon,
            hours=[],
            available=False,
            limitation_note="Historical air quality data is temporarily unavailable.",
        )

    history_hours: list[ForecastHour] = []
    for hour_data in data.get("hoursInfo", []):
        h_indexes = [_parse_index(i) for i in hour_data.get("indexes", [])]
        h_pollutants = [_parse_pollutant(p) for p in hour_data.get("pollutants", [])]
        primary = _choose_primary_index(h_indexes)
        history_hours.append(
            ForecastHour(
                date_time=hour_data.get("dateTime", ""),
                indexes=h_indexes,
                pollutants=h_pollutants,
                dominant_pollutant=primary.dominant_pollutant if primary else None,
            )
        )

    result = AirQualityHistory(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        hours=history_hours,
        available=True,
    )
    cache_module.set(cache_key, result)
    return result
