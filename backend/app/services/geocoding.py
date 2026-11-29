"""Geocoding service using Open-Meteo Geocoding API (no billing/key required)."""
from __future__ import annotations

import logging
import re
from typing import Any

import httpx

from app.core import cache as cache_module
from app.core.constants import GEOCODING_HTTP_TIMEOUT_SECONDS, OPEN_METEO_GEOCODING_URL
from app.core.http_client import get_http_client

logger = logging.getLogger(__name__)

_COORD_RE = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$")


def _make_location_cache_key(query: str) -> str:
    return f"geo:om:search:{query.lower().strip()}"


def _make_reverse_cache_key(lat: float, lon: float) -> str:
    return f"geo:om:reverse:{round(lat, 4)}:{round(lon, 4)}"


def _normalize_geocoding_item(item: dict[str, Any]) -> dict[str, Any] | None:
    lat = item.get("latitude")
    lon = item.get("longitude")
    if lat is None or lon is None:
        return None
    lat_f, lon_f = float(lat), float(lon)
    if not (-90.0 <= lat_f <= 90.0 and -180.0 <= lon_f <= 180.0):
        return None
    name = str(item.get("name", "")).strip()
    admin1 = str(item.get("admin1", "")).strip()
    country = str(item.get("country", "")).strip()
    parts = [part for part in (name, admin1, country) if part]
    return {
        "place_id": str(item.get("id", "")),
        "name": name or f"{lat_f}, {lon_f}",
        "formatted_address": ", ".join(parts) if parts else name,
        "latitude": lat_f,
        "longitude": lon_f,
        "types": [str(item.get("feature_code", "place"))],
    }


async def _fetch_geocoding_results(query: str) -> list[dict[str, Any]]:
    """Fetch and normalize location suggestions from Open-Meteo Geocoding API."""
    params: dict[str, str | int] = {
        "name": query,
        "count": 6,
        "language": "en",
        "format": "json",
    }
    async with get_http_client() as client:
        response = await client.get(
            OPEN_METEO_GEOCODING_URL,
            params=params,
            timeout=GEOCODING_HTTP_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        data = response.json()

    raw_results = data.get("results", []) if isinstance(data, dict) else []
    normalized: list[dict[str, Any]] = []
    for item in raw_results:
        if isinstance(item, dict):
            entry = _normalize_geocoding_item(item)
            if entry is not None:
                normalized.append(entry)
    return normalized


async def search_locations(query: str, _api_key: str = "") -> list[dict[str, Any]]:
    """Search locations by text query via Open-Meteo Geocoding API."""
    coord_match = _COORD_RE.match(query)
    if coord_match:
        lat, lon = float(coord_match.group(1)), float(coord_match.group(2))
        return [await reverse_geocode(lat, lon)] if -90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0 else []

    cache_key = _make_location_cache_key(query)
    cached = cache_module.get(cache_key, geo=True)
    if isinstance(cached, list):
        return cached

    try:
        results = await _fetch_geocoding_results(query)
        cache_module.set(cache_key, results, geo=True)
        return results
    except httpx.HTTPStatusError as exc:
        logger.error("Open-Meteo Geocoding HTTP error: %s", exc.response.status_code)
        return []
    except Exception as exc:
        logger.error("Open-Meteo Geocoding unexpected error: %s", exc)
        return []


async def reverse_geocode(lat: float, lon: float, _api_key: str = "") -> dict[str, Any]:
    """Return a coordinate-labeled location entry without paid reverse geocoding."""
    cache_key = _make_reverse_cache_key(lat, lon)
    cached = cache_module.get(cache_key, geo=True)
    if isinstance(cached, dict):
        return cached

    result: dict[str, Any] = {
        "place_id": f"{lat:.4f},{lon:.4f}",
        "name": f"Selected Location ({lat:.2f}, {lon:.2f})",
        "formatted_address": f"{lat:.4f}, {lon:.4f}",
        "latitude": lat,
        "longitude": lon,
        "types": ["coordinates"],
    }
    cache_module.set(cache_key, result, geo=True)
    return result
