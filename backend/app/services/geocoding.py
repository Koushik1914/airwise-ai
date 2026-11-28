"""Geocoding service using Open-Meteo Geocoding API (no billing/key required)."""

from __future__ import annotations

import logging
import re
from typing import Any

import httpx

from app.core import cache as cache_module

logger = logging.getLogger(__name__)

_OPEN_METEO_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
_TIMEOUT = 10.0
_COORD_RE = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$")


def _make_location_cache_key(query: str) -> str:
    return f"geo:om:search:{query.lower().strip()}"


def _make_reverse_cache_key(lat: float, lon: float) -> str:
    return f"geo:om:reverse:{round(lat, 4)}:{round(lon, 4)}"


async def search_locations(query: str, api_key: str = "") -> list[dict[str, Any]]:
    """Search locations by text query via Open-Meteo Geocoding API."""
    coord_match = _COORD_RE.match(query)
    if coord_match:
        lat = float(coord_match.group(1))
        lon = float(coord_match.group(2))
        return [await reverse_geocode(lat, lon, api_key)]

    cache_key = _make_location_cache_key(query)
    cached = cache_module.get(cache_key, geo=True)
    if cached is not None:
        return cached  # type: ignore[return-value]

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                _OPEN_METEO_GEOCODE_URL,
                params={"name": query, "count": 6, "language": "en", "format": "json"},
            )
            response.raise_for_status()
            data = response.json()

        results: list[dict[str, Any]] = []
        for item in data.get("results", []):
            name = str(item.get("name", "")).strip()
            admin1 = str(item.get("admin1", "")).strip()
            country = str(item.get("country", "")).strip()
            parts = [p for p in (name, admin1, country) if p]
            results.append(
                {
                    "place_id": str(item.get("id", "")),
                    "name": name,
                    "formatted_address": ", ".join(parts) if parts else name,
                    "latitude": item.get("latitude"),
                    "longitude": item.get("longitude"),
                    "types": [str(item.get("feature_code", "place"))],
                }
            )

        cache_module.set(cache_key, results, geo=True)
        return results

    except httpx.HTTPStatusError as exc:
        logger.error("Open-Meteo Geocoding HTTP error: %s", exc.response.status_code)
        return []
    except Exception as exc:
        logger.error("Open-Meteo Geocoding unexpected error: %s", exc)
        return []


async def reverse_geocode(lat: float, lon: float, api_key: str = "") -> dict[str, Any]:
    """Return a clean coordinate-labeled location entry without external paid reverse geocoding."""
    cache_key = _make_reverse_cache_key(lat, lon)
    cached = cache_module.get(cache_key, geo=True)
    if cached is not None:
        return cached  # type: ignore[return-value]

    label = f"Selected Location ({lat:.2f}, {lon:.2f})"
    result = {
        "place_id": f"{lat:.4f},{lon:.4f}",
        "name": label,
        "formatted_address": f"{lat:.4f}, {lon:.4f}",
        "latitude": lat,
        "longitude": lon,
        "types": ["coordinates"],
    }
    cache_module.set(cache_key, result, geo=True)
    return result
