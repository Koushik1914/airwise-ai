"""Geocoding service using Google Geocoding API."""

from __future__ import annotations

import logging
from typing import Any

import httpx

from app.core import cache as cache_module

logger = logging.getLogger(__name__)

_GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"
_TIMEOUT = 10.0


def _make_location_cache_key(query: str) -> str:
    return f"geo:search:{query.lower().strip()}"


def _make_reverse_cache_key(lat: float, lon: float) -> str:
    return f"geo:reverse:{round(lat, 4)}:{round(lon, 4)}"


def _extract_short_name(item: dict[str, Any]) -> str:
    formatted = item.get("formatted_address", "")
    for comp in item.get("address_components", []):
        types = comp.get("types", [])
        if "locality" in types or "sublocality" in types or "administrative_area_level_1" in types:
            return str(comp.get("long_name", "")).strip() or formatted.split(",")[0]
    return formatted.split(",")[0].strip() if formatted else ""


async def search_locations(query: str, api_key: str) -> list[dict[str, Any]]:
    """Search locations by text query. Returns list of result dicts."""
    cache_key = _make_location_cache_key(query)
    cached = cache_module.get(cache_key, geo=True)
    if cached is not None:
        return cached  # type: ignore[return-value]

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                _GEOCODE_URL,
                params={"address": query, "key": api_key},
            )
            response.raise_for_status()
            data = response.json()

        if data.get("status") not in {"OK", "ZERO_RESULTS"}:
            logger.warning("Geocoding API returned status=%s for query=%r", data.get("status"), query)
            return []

        results = []
        for item in data.get("results", []):
            loc = item.get("geometry", {}).get("location", {})
            results.append(
                {
                    "place_id": item.get("place_id", ""),
                    "name": _extract_short_name(item),
                    "formatted_address": item.get("formatted_address", ""),
                    "latitude": loc.get("lat"),
                    "longitude": loc.get("lng"),
                    "types": item.get("types", []),
                }
            )

        cache_module.set(cache_key, results, geo=True)
        return results

    except httpx.HTTPStatusError as exc:
        logger.error("Geocoding HTTP error: %s", exc.response.status_code)
        return []
    except Exception as exc:
        logger.error("Geocoding unexpected error: %s", exc)
        return []


async def reverse_geocode(lat: float, lon: float, api_key: str) -> dict[str, Any]:
    """Reverse geocode coordinates to a human-readable address."""
    cache_key = _make_reverse_cache_key(lat, lon)
    cached = cache_module.get(cache_key, geo=True)
    if cached is not None:
        return cached  # type: ignore[return-value]

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                _GEOCODE_URL,
                params={"latlng": f"{lat},{lon}", "key": api_key},
            )
            response.raise_for_status()
            data = response.json()

        if data.get("status") not in {"OK", "ZERO_RESULTS"}:
            logger.warning(
                "Reverse geocoding API returned status=%s for lat=%s lon=%s",
                data.get("status"),
                lat,
                lon,
            )
            return {"formatted_address": f"{lat}, {lon}", "name": f"{lat:.2f}, {lon:.2f}"}

        results = data.get("results", [])
        if not results:
            return {"formatted_address": f"{lat}, {lon}", "name": f"{lat:.2f}, {lon:.2f}"}

        item = results[0]
        result = {
            "place_id": item.get("place_id", ""),
            "name": _extract_short_name(item),
            "formatted_address": item.get("formatted_address", f"{lat}, {lon}"),
            "latitude": lat,
            "longitude": lon,
            "types": item.get("types", []),
        }
        cache_module.set(cache_key, result, geo=True)
        return result

    except httpx.HTTPStatusError as exc:
        logger.error("Reverse geocoding HTTP error: %s", exc.response.status_code)
        return {"formatted_address": f"{lat}, {lon}", "name": f"{lat:.2f}, {lon:.2f}"}
    except Exception as exc:
        logger.error("Reverse geocoding unexpected error: %s", exc)
        return {"formatted_address": f"{lat}, {lon}", "name": f"{lat:.2f}, {lon:.2f}"}
