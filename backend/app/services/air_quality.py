"""Air Quality service using Open-Meteo Air Quality API (no billing/key required)."""
from __future__ import annotations

import asyncio
import logging
from datetime import UTC, datetime
from typing import Any

import httpx

from app.core import cache as cache_module
from app.core.constants import (
    EUROPEAN_AQI_BANDS,
    EUROPEAN_AQI_EXTREME,
    MAX_FORECAST_HOURS,
    MAX_HISTORY_HOURS,
    MAX_HTTP_RETRIES,
    OPEN_METEO_AIR_QUALITY_URL,
    OPEN_METEO_DATA_SOURCE,
    POLLUTANT_METADATA,
    RETRY_BACKOFF_SECONDS,
    US_AQI_BANDS,
    US_AQI_HAZARDOUS,
)
from app.core.exceptions import AirQualityUnavailableError
from app.core.http_client import get_http_client
from app.schemas.air_quality import (
    AirQualityData,
    AirQualityForecast,
    AirQualityHistory,
    AirQualityIndex,
    ForecastHour,
    PollutantInfo,
)

logger = logging.getLogger(__name__)

_HealthAdvice = dict[str, str]

_HEALTH_RECOMMENDATION_TIERS: tuple[tuple[int, _HealthAdvice], ...] = (
    (
        50,
        {
            "generalPopulation": "Air quality is satisfactory. Normal outdoor activities are generally fine.",
            "children": "Enjoy usual outdoor play while staying hydrated.",
            "elderly": "Favorable conditions for light outdoor walks.",
            "lungDiseasePopulation": "Keep routine medication handy as usual.",
            "athletes": "Good conditions for outdoor training.",
        },
    ),
    (
        100,
        {
            "generalPopulation": "Acceptable air quality; unusually sensitive people should watch for mild symptoms.",
            "children": "Normal outdoor play is fine; take breaks if coughing occurs.",
            "elderly": "Consider shorter outdoor exertion near busy roads.",
            "lungDiseasePopulation": "Limit prolonged heavy exertion near high-traffic corridors.",
            "athletes": "Monitor breathing during intense long sessions.",
        },
    ),
    (
        150,
        {
            "generalPopulation": "Sensitive groups should reduce prolonged or heavy outdoor exertion.",
            "children": "Take more frequent indoor breaks during vigorous outdoor play.",
            "elderly": "Prefer low-traffic midday hours for short walks.",
            "lungDiseasePopulation": "Reduce prolonged outdoor activity and keep rescue inhalers accessible.",
            "athletes": "Shorten outdoor workouts or shift high-intensity sessions indoors.",
        },
    ),
    (
        200,
        {
            "generalPopulation": (
                "Everyone should reduce prolonged or heavy outdoor exertion; "
                "keep windows closed during traffic peaks."
            ),
            "children": "Move active sports indoors where possible.",
            "elderly": "Stay indoors during morning and evening smog peaks.",
            "lungDiseasePopulation": "Avoid strenuous outdoor exertion; use HEPA filtration indoors if available.",
            "athletes": "Reschedule intense outdoor training indoors.",
        },
    ),
)

_SEVERE_HEALTH_ADVICE: _HealthAdvice = {
    "generalPopulation": (
        "Health alert: minimize outdoor exertion, wear a well-fitted N95/KN95 mask outdoors, "
        "and keep indoor spaces sealed during peaks."
    ),
    "children": "Keep children indoors with low-dust activities and monitor for respiratory discomfort.",
    "elderly": "Avoid outdoor exertion; consult a clinician promptly if shortness of breath occurs.",
    "lungDiseasePopulation": "Remain indoors with clean filtered air and follow your clinician's action plan.",
    "athletes": "Avoid outdoor exercise; switch to indoor mobility or recovery workouts.",
}


def _classify_band(value: int | None, bands: tuple[tuple[int, str], ...], fallback: str) -> str | None:
    if value is None:
        return None
    for upper, label in bands:
        if value <= upper:
            return label
    return fallback


def _determine_dominant(values: dict[str, float | None]) -> str | None:
    """Determine dominant pollutant using normalized concentration-to-threshold ratios."""
    best_code: str | None = None
    best_ratio = -1.0
    for om_key, code, _, _, threshold in POLLUTANT_METADATA:
        val = values.get(om_key)
        if val is not None and threshold > 0:
            ratio = val / threshold
            if ratio > best_ratio:
                best_ratio = ratio
                best_code = code
    return best_code


def _build_health_recommendations(us_aqi: int | None) -> dict[str, str]:
    if us_aqi is None:
        return {}
    for upper, advice in _HEALTH_RECOMMENDATION_TIERS:
        if us_aqi <= upper:
            return dict(advice)
    return dict(_SEVERE_HEALTH_ADVICE)


def _build_indexes(us_aqi: int | None, eaqi: int | None, dominant: str | None) -> list[AirQualityIndex]:
    """Build standardized US AQI and European AQI entries without mixing scales."""
    indexes: list[AirQualityIndex] = []
    if us_aqi is not None:
        indexes.append(
            AirQualityIndex(
                code="us_aqi",
                display_name="US AQI (EPA)",
                aqi=us_aqi,
                aqi_display=str(us_aqi),
                category=_classify_band(us_aqi, US_AQI_BANDS, US_AQI_HAZARDOUS),
                dominant_pollutant=dominant,
            )
        )
    if eaqi is not None:
        indexes.append(
            AirQualityIndex(
                code="european_aqi",
                display_name="European AQI",
                aqi=eaqi,
                aqi_display=str(eaqi),
                category=_classify_band(eaqi, EUROPEAN_AQI_BANDS, EUROPEAN_AQI_EXTREME),
                dominant_pollutant=dominant,
            )
        )
    return indexes


def _build_pollutants(values: dict[str, float | None], dominant: str | None) -> list[PollutantInfo]:
    """Build normalized pollutant records from Open-Meteo concentration maps."""
    return [
        PollutantInfo(
            code=code,
            display_name=disp,
            full_name=full,
            concentration=values.get(om_key),
            unit="µg/m³",
            dominant_pollutant=(code == dominant),
        )
        for om_key, code, disp, full, _ in POLLUTANT_METADATA
    ]


def _location_cache_key(lat: float, lon: float, kind: str) -> str:
    return f"aq:om:{kind}:{round(lat, 4)}:{round(lon, 4)}"


def _to_optional_int(raw: Any) -> int | None:
    return int(round(float(raw))) if raw is not None else None


def _to_optional_float(raw: Any) -> float | None:
    return float(raw) if raw is not None else None


async def _request_open_meteo_once(params: dict[str, str | int | float]) -> dict[str, Any]:
    """Execute a single Open-Meteo HTTP GET and validate JSON dictionary shape."""
    async with get_http_client() as client:
        resp = await client.get(OPEN_METEO_AIR_QUALITY_URL, params=params)
        resp.raise_for_status()
        payload = resp.json()
        if not isinstance(payload, dict):
            raise AirQualityUnavailableError("Malformed air quality API payload.")
        return payload


async def _fetch_open_meteo(
    lat: float,
    lon: float,
    past_hours: int = 24,
    forecast_hours: int = 24,
) -> dict[str, Any]:
    """Call Open-Meteo Air Quality API with bounded retries on transient network errors."""
    fields = "us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone"
    params: dict[str, str | int | float] = {
        "latitude": lat,
        "longitude": lon,
        "current": fields,
        "hourly": fields,
        "past_hours": past_hours,
        "forecast_hours": forecast_hours,
        "timezone": "auto",
    }

    last_exc: Exception | None = None
    for attempt in range(MAX_HTTP_RETRIES + 1):
        try:
            return await _request_open_meteo_once(params)
        except httpx.HTTPStatusError as exc:
            status_code = exc.response.status_code
            logger.error("Open-Meteo AQ HTTP error %s (attempt %d)", status_code, attempt + 1)
            if status_code < 500 and status_code != 429:
                raise AirQualityUnavailableError(f"Air Quality API error: {status_code}") from exc
            last_exc = exc
        except (httpx.TimeoutException, httpx.TransportError) as exc:
            logger.warning("Open-Meteo AQ transient error (attempt %d): %s", attempt + 1, exc)
            last_exc = exc
        except AirQualityUnavailableError:
            raise
        except Exception as exc:
            logger.error("Open-Meteo AQ unexpected error: %s", exc)
            raise AirQualityUnavailableError("Failed to fetch air quality data.") from exc

        if attempt < MAX_HTTP_RETRIES:
            await asyncio.sleep(RETRY_BACKOFF_SECONDS * (attempt + 1))

    if isinstance(last_exc, httpx.HTTPStatusError):
        raise AirQualityUnavailableError(f"Air Quality API error: {last_exc.response.status_code}") from last_exc
    raise AirQualityUnavailableError("Failed to fetch air quality data after retries.") from last_exc


def _parse_hourly_entry(hourly: dict[str, Any], index: int, time_str: str) -> ForecastHour:
    us_list = hourly.get("us_aqi", [])
    eaqi_list = hourly.get("european_aqi", [])
    us_val = _to_optional_int(us_list[index]) if index < len(us_list) else None
    eaqi_val = _to_optional_int(eaqi_list[index]) if index < len(eaqi_list) else None

    values: dict[str, float | None] = {}
    for om_key, _, _, _, _ in POLLUTANT_METADATA:
        arr = hourly.get(om_key, [])
        values[om_key] = _to_optional_float(arr[index]) if index < len(arr) else None

    dom = _determine_dominant(values)
    return ForecastHour(
        date_time=time_str,
        indexes=_build_indexes(us_val, eaqi_val, dom),
        pollutants=_build_pollutants(values, dom),
        dominant_pollutant=dom,
    )


def _build_hourly_list(hourly: dict[str, Any], start_idx: int, end_idx: int) -> list[ForecastHour]:
    times = hourly.get("time", [])
    if not isinstance(times, list):
        return []
    safe_start = max(0, start_idx)
    safe_end = min(len(times), end_idx)
    return [_parse_hourly_entry(hourly, idx, str(times[idx])) for idx in range(safe_start, safe_end)]


async def get_current_conditions(lat: float, lon: float, _api_key: str = "") -> AirQualityData:
    """Fetch current air quality conditions from Open-Meteo Air Quality API."""
    cache_key = _location_cache_key(lat, lon, "current")
    cached = cache_module.get(cache_key)
    if isinstance(cached, AirQualityData):
        return cached

    data = await _fetch_open_meteo(lat, lon, past_hours=24, forecast_hours=24)
    current = data.get("current", {})
    if not isinstance(current, dict):
        raise AirQualityUnavailableError("Malformed current air quality readings.")

    us_aqi = _to_optional_int(current.get("us_aqi"))
    eaqi = _to_optional_int(current.get("european_aqi"))
    values = {om_key: _to_optional_float(current.get(om_key)) for om_key, _, _, _, _ in POLLUTANT_METADATA}
    dom = _determine_dominant(values)

    dt = str(current.get("time") or datetime.now(tz=UTC).isoformat())
    result = AirQualityData(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        date_time=dt,
        indexes=_build_indexes(us_aqi, eaqi, dom),
        pollutants=_build_pollutants(values, dom),
        health_recommendations=_build_health_recommendations(us_aqi),
        dominant_pollutant=dom,
        overall_aqi=us_aqi,
        overall_category=_classify_band(us_aqi, US_AQI_BANDS, US_AQI_HAZARDOUS),
        data_source=OPEN_METEO_DATA_SOURCE,
        is_estimate=True,
    )
    cache_module.set(cache_key, result)
    return result


async def get_forecast(
    lat: float,
    lon: float,
    _api_key: str = "",
    hours: int = 24,
) -> AirQualityForecast:
    """Fetch hourly air quality forecast from Open-Meteo Air Quality API."""
    bounded_hours = max(1, min(hours, MAX_FORECAST_HOURS))
    cache_key = _location_cache_key(lat, lon, f"forecast:{bounded_hours}")
    cached = cache_module.get(cache_key)
    if isinstance(cached, AirQualityForecast):
        return cached

    data = await _fetch_open_meteo(lat, lon, past_hours=24, forecast_hours=bounded_hours)
    hourly = data.get("hourly", {})
    if not isinstance(hourly, dict):
        hourly = {}
    times = hourly.get("time", [])
    total = len(times) if isinstance(times, list) else 0
    split = min(24, total)

    result = AirQualityForecast(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        forecast_hours=_build_hourly_list(hourly, split, total),
        data_source=OPEN_METEO_DATA_SOURCE,
    )
    cache_module.set(cache_key, result)
    return result


async def get_history(
    lat: float,
    lon: float,
    _api_key: str = "",
    hours: int = 24,
) -> AirQualityHistory:
    """Fetch recent hourly air quality history from Open-Meteo Air Quality API."""
    bounded_hours = max(1, min(hours, MAX_HISTORY_HOURS))
    cache_key = _location_cache_key(lat, lon, f"history:{bounded_hours}")
    cached = cache_module.get(cache_key)
    if isinstance(cached, AirQualityHistory):
        return cached

    try:
        data = await _fetch_open_meteo(lat, lon, past_hours=bounded_hours, forecast_hours=1)
    except AirQualityUnavailableError as exc:
        return AirQualityHistory(
            location_name=f"{round(lat, 4)}, {round(lon, 4)}",
            latitude=lat,
            longitude=lon,
            hours=[],
            data_source=OPEN_METEO_DATA_SOURCE,
            available=False,
            limitation_note=exc.message,
        )

    hourly = data.get("hourly", {})
    if not isinstance(hourly, dict):
        hourly = {}
    times = hourly.get("time", [])
    total = len(times) if isinstance(times, list) else 0

    result = AirQualityHistory(
        location_name=f"{round(lat, 4)}, {round(lon, 4)}",
        latitude=lat,
        longitude=lon,
        hours=_build_hourly_list(hourly, 0, min(bounded_hours, total)),
        data_source=OPEN_METEO_DATA_SOURCE,
        available=True,
    )
    cache_module.set(cache_key, result)
    return result
