"""Air Quality service using Open-Meteo Air Quality API (no billing/key required)."""

from __future__ import annotations

import logging
from datetime import UTC, datetime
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

_OPEN_METEO_AQ_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
_TIMEOUT = 15.0
_DATA_SOURCE = "Open-Meteo Air Quality API (CAMS / modeled estimate)"

_POLLUTANT_META = [
    ("pm2_5", "pm25", "PM2.5", "Fine Particulate Matter (<2.5 µm)", 35.0),
    ("pm10", "pm10", "PM10", "Inhalable Particulate Matter (<10 µm)", 150.0),
    ("nitrogen_dioxide", "no2", "NO2", "Nitrogen Dioxide", 100.0),
    ("ozone", "o3", "O3", "Ground-level Ozone", 100.0),
    ("carbon_monoxide", "co", "CO", "Carbon Monoxide", 4000.0),
    ("sulphur_dioxide", "so2", "SO2", "Sulfur Dioxide", 40.0),
]


def _us_aqi_category(aqi: int | None) -> str | None:
    if aqi is None:
        return None
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Moderate"
    if aqi <= 150:
        return "Unhealthy for Sensitive Groups"
    if aqi <= 200:
        return "Unhealthy"
    if aqi <= 300:
        return "Very Unhealthy"
    return "Hazardous"


def _eaqi_category(eaqi: int | None) -> str | None:
    if eaqi is None:
        return None
    if eaqi <= 20:
        return "Good"
    if eaqi <= 40:
        return "Fair"
    if eaqi <= 60:
        return "Moderate"
    if eaqi <= 80:
        return "Poor"
    if eaqi <= 100:
        return "Very Poor"
    return "Extremely Poor"


def _determine_dominant(values: dict[str, float | None]) -> str | None:
    best_code: str | None = None
    best_ratio = -1.0
    for om_key, code, _, _, ref in _POLLUTANT_META:
        val = values.get(om_key)
        if val is not None and ref > 0:
            ratio = float(val) / ref
            if ratio > best_ratio:
                best_ratio = ratio
                best_code = code
    return best_code


def _build_health_recommendations(us_aqi: int | None) -> dict[str, str]:
    if us_aqi is None:
        return {}
    if us_aqi <= 50:
        return {
            "generalPopulation": "Air quality is satisfactory. Normal outdoor activities are generally fine.",
            "children": "Enjoy usual outdoor play while staying hydrated.",
            "elderly": "Favorable conditions for light outdoor walks.",
            "lungDiseasePopulation": "Keep routine medication handy as usual.",
            "athletes": "Good conditions for outdoor training.",
        }
    if us_aqi <= 100:
        return {
            "generalPopulation": "Acceptable air quality; unusually sensitive people should watch for mild symptoms.",
            "children": "Normal outdoor play is fine; take breaks if coughing occurs.",
            "elderly": "Consider shorter outdoor exertion near busy roads.",
            "lungDiseasePopulation": "Limit prolonged heavy exertion near high-traffic corridors.",
            "athletes": "Monitor breathing during intense long sessions.",
        }
    if us_aqi <= 150:
        return {
            "generalPopulation": "Sensitive groups should reduce prolonged or heavy outdoor exertion.",
            "children": "Take more frequent indoor breaks during vigorous outdoor play.",
            "elderly": "Prefer low-traffic midday hours for short walks.",
            "lungDiseasePopulation": "Reduce prolonged outdoor activity and keep rescue inhalers accessible.",
            "athletes": "Shorten outdoor workouts or shift high-intensity sessions indoors.",
        }
    if us_aqi <= 200:
        return {
            "generalPopulation": (
                "Everyone should reduce prolonged or heavy outdoor exertion; "
                "keep windows closed during traffic peaks."
            ),
            "children": "Move active sports indoors where possible.",
            "elderly": "Stay indoors during morning and evening smog peaks.",
            "lungDiseasePopulation": "Avoid strenuous outdoor exertion; use HEPA filtration indoors if available.",
            "athletes": "Reschedule intense outdoor training indoors.",
        }
    return {
        "generalPopulation": (
            "Health alert: minimize outdoor exertion, wear a well-fitted N95/KN95 mask outdoors, "
            "and keep indoor spaces sealed during peaks."
        ),
        "children": "Keep children indoors with low-dust activities and monitor for respiratory discomfort.",
        "elderly": "Avoid outdoor exertion; consult a clinician promptly if shortness of breath occurs.",
        "lungDiseasePopulation": "Remain indoors with clean filtered air and follow your clinician's action plan.",
        "athletes": "Avoid outdoor exercise; switch to indoor mobility or recovery workouts.",
    }


def _location_cache_key(lat: float, lon: float, kind: str) -> str:
    return f"aq:om:{kind}:{round(lat, 4)}:{round(lon, 4)}"


async def _fetch_open_meteo(lat: float, lon: float, past_hours: int = 24, forecast_hours: int = 24) -> dict[str, Any]:
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
        "hourly": "us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
        "past_hours": past_hours,
        "forecast_hours": forecast_hours,
        "timezone": "auto",
    }
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.get(_OPEN_METEO_AQ_URL, params=params)
            resp.raise_for_status()
            return resp.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Open-Meteo AQ HTTP error: %s", exc.response.status_code)
        raise RuntimeError(f"Air Quality API error: {exc.response.status_code}") from exc
    except Exception as exc:
        logger.error("Open-Meteo AQ unexpected error: %s", exc)
        raise RuntimeError("Failed to fetch air quality data.") from exc


def _build_hourly_list(
    hourly: dict[str, Any],
    start_idx: int,
    end_idx: int,
) -> list[ForecastHour]:
    times = hourly.get("time", [])
    us_list = hourly.get("us_aqi", [])
    eaqi_list = hourly.get("european_aqi", [])
    results: list[ForecastHour] = []

    for i in range(max(0, start_idx), min(len(times), end_idx)):
        us_val = int(round(us_list[i])) if i < len(us_list) and us_list[i] is not None else None
        eaqi_val = int(round(eaqi_list[i])) if i < len(eaqi_list) and eaqi_list[i] is not None else None

        values: dict[str, float | None] = {}
        for om_key, _, _, _, _ in _POLLUTANT_META:
            arr = hourly.get(om_key, [])
            values[om_key] = float(arr[i]) if i < len(arr) and arr[i] is not None else None

        dom = _determine_dominant(values)
        h_indexes = []
        if us_val is not None:
            h_indexes.append(
                AirQualityIndex(
                    code="us_aqi",
                    display_name="US AQI",
                    aqi=us_val,
                    aqi_display=str(us_val),
                    category=_us_aqi_category(us_val),
                    dominant_pollutant=dom,
                )
            )
        if eaqi_val is not None:
            h_indexes.append(
                AirQualityIndex(
                    code="european_aqi",
                    display_name="European AQI",
                    aqi=eaqi_val,
                    aqi_display=str(eaqi_val),
                    category=_eaqi_category(eaqi_val),
                    dominant_pollutant=dom,
                )
            )

        h_pollutants = [
            PollutantInfo(
                code=code,
                display_name=disp,
                full_name=full,
                concentration=values.get(om_key),
                unit="µg/m³",
                dominant_pollutant=(code == dom),
            )
            for om_key, code, disp, full, _ in _POLLUTANT_META
        ]

        results.append(
            ForecastHour(
                date_time=str(times[i]),
                indexes=h_indexes,
                pollutants=h_pollutants,
                dominant_pollutant=dom,
            )
        )
    return results


async def get_current_conditions(lat: float, lon: float, api_key: str = "") -> AirQualityData:
    """Fetch current air quality from Open-Meteo Air Quality API."""
    cache_key = _location_cache_key(lat, lon, "current")
    cached = cache_module.get(cache_key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    data = await _fetch_open_meteo(lat, lon, past_hours=24, forecast_hours=24)
    current = data.get("current", {})

    us_aqi = int(round(current["us_aqi"])) if current.get("us_aqi") is not None else None
    eaqi = int(round(current["european_aqi"])) if current.get("european_aqi") is not None else None

    values = {om_key: current.get(om_key) for om_key, _, _, _, _ in _POLLUTANT_META}
    dom = _determine_dominant(values)

    indexes: list[AirQualityIndex] = []
    if us_aqi is not None:
        indexes.append(
            AirQualityIndex(
                code="us_aqi",
                display_name="US AQI (EPA)",
                aqi=us_aqi,
                aqi_display=str(us_aqi),
                category=_us_aqi_category(us_aqi),
                dominant_pollutant=dom,
            )
        )
    if eaqi is not None:
        indexes.append(
            AirQualityIndex(
                code="european_aqi",
                display_name="European AQI",
                aqi=eaqi,
                aqi_display=str(eaqi),
                category=_eaqi_category(eaqi),
                dominant_pollutant=dom,
            )
        )

    pollutants = [
        PollutantInfo(
            code=code,
            display_name=disp,
            full_name=full,
            concentration=float(values[om_key]) if values.get(om_key) is not None else None,
            unit="µg/m³",
            dominant_pollutant=(code == dom),
        )
        for om_key, code, disp, full, _ in _POLLUTANT_META
    ]

    dt = str(current.get("time") or datetime.now(tz=UTC).isoformat())
    result = AirQualityData(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        date_time=dt,
        indexes=indexes,
        pollutants=pollutants,
        health_recommendations=_build_health_recommendations(us_aqi),
        dominant_pollutant=dom,
        overall_aqi=us_aqi,
        overall_category=_us_aqi_category(us_aqi),
        data_source=_DATA_SOURCE,
        is_estimate=True,
    )
    cache_module.set(cache_key, result)
    return result


async def get_forecast(
    lat: float,
    lon: float,
    api_key: str = "",
    hours: int = 24,
) -> AirQualityForecast:
    """Fetch hourly air quality forecast from Open-Meteo Air Quality API."""
    hours = max(1, min(hours, 96))
    cache_key = _location_cache_key(lat, lon, f"forecast:{hours}")
    cached = cache_module.get(cache_key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    data = await _fetch_open_meteo(lat, lon, past_hours=24, forecast_hours=hours)
    hourly = data.get("hourly", {})
    total = len(hourly.get("time", []))
    # First 24 entries are past_hours, remaining are forecast_hours
    split = min(24, total)
    forecast_hours = _build_hourly_list(hourly, split, total)

    result = AirQualityForecast(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        forecast_hours=forecast_hours,
        data_source=_DATA_SOURCE,
    )
    cache_module.set(cache_key, result)
    return result


async def get_history(
    lat: float,
    lon: float,
    api_key: str = "",
    hours: int = 24,
) -> AirQualityHistory:
    """Fetch recent hourly air quality history from Open-Meteo Air Quality API."""
    hours = max(1, min(hours, 168))
    cache_key = _location_cache_key(lat, lon, f"history:{hours}")
    cached = cache_module.get(cache_key)
    if cached is not None:
        return cached  # type: ignore[return-value]

    try:
        data = await _fetch_open_meteo(lat, lon, past_hours=hours, forecast_hours=1)
    except RuntimeError as exc:
        return AirQualityHistory(
            location_name=f"{round(lat, 4)}, {round(lon, 4)}",
            latitude=lat,
            longitude=lon,
            hours=[],
            data_source=_DATA_SOURCE,
            available=False,
            limitation_note=str(exc),
        )

    hourly = data.get("hourly", {})
    total = len(hourly.get("time", []))
    past_end = min(hours, total)
    history_hours = _build_hourly_list(hourly, 0, past_end)

    result = AirQualityHistory(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        hours=history_hours,
        data_source=_DATA_SOURCE,
        available=True,
    )
    cache_module.set(cache_key, result)
    return result
