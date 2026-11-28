"""Unit tests for Google Air Quality and Geocoding services using HTTP mocks."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest

from app.core import cache as cache_module
from app.services import air_quality as aq_service
from app.services import geocoding as geo_service


@pytest.fixture(autouse=True)
def clear_cache_before_test() -> None:
    cache_module.clear_all()


@pytest.mark.asyncio
async def test_current_conditions_prefers_cpcb_and_parses_pollutants() -> None:
    sample_response = {
        "dateTime": "2026-11-28T08:00:00Z",
        "indexes": [
            {"code": "uaqi", "displayName": "Universal AQI", "aqi": 65, "category": "Moderate"},
            {
                "code": "ind_cpcb",
                "displayName": "NAQI (India)",
                "aqi": 245,
                "category": "Poor",
                "dominantPollutant": "pm25",
            },
        ],
        "pollutants": [
            {
                "code": "pm25",
                "displayName": "PM2.5",
                "fullName": "Fine particulate matter",
                "concentration": {"value": 103.5, "units": "MICROGRAMS_PER_CUBIC_METER"},
            },
            {
                "code": "no2",
                "displayName": "NO2",
                "fullName": "Nitrogen dioxide",
                "concentration": None,
            },
        ],
        "healthRecommendations": {"generalPopulation": "Reduce prolonged outdoor exertion."},
    }

    mock_resp = MagicMock()
    mock_resp.json.return_value = sample_response
    mock_resp.raise_for_status.return_value = None

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.post.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        result = await aq_service.get_current_conditions(28.6139, 77.2090, "fake-key")

    assert result.overall_aqi == 245
    assert result.overall_category == "Poor"
    assert result.dominant_pollutant == "pm25"
    assert result.is_estimate is True
    assert len(result.pollutants) == 2
    assert result.pollutants[0].dominant_pollutant is True
    assert result.pollutants[1].concentration is None

    # Second call should hit cache without another HTTP request
    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        cached_result = await aq_service.get_current_conditions(28.6139, 77.2090, "fake-key")
    assert cached_result.overall_aqi == 245
    assert mock_client.post.call_count == 1


@pytest.mark.asyncio
async def test_current_conditions_http_error_raises_runtime_error() -> None:
    req = httpx.Request("POST", "https://airquality.googleapis.com/v1/currentConditions:lookup")
    resp = httpx.Response(403, request=req)
    mock_resp = MagicMock()
    mock_resp.raise_for_status.side_effect = httpx.HTTPStatusError("403", request=req, response=resp)

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.post.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(RuntimeError, match="403"):
            await aq_service.get_current_conditions(28.6139, 77.2090, "fake-key")


@pytest.mark.asyncio
async def test_forecast_parsing() -> None:
    sample_fc = {
        "hourlyForecasts": [
            {
                "dateTime": "2026-11-28T09:00:00Z",
                "indexes": [{"code": "ind_cpcb", "displayName": "NAQI", "aqi": 190, "dominantPollutant": "pm10"}],
                "pollutants": [],
            }
        ]
    }
    mock_resp = MagicMock()
    mock_resp.json.return_value = sample_fc
    mock_resp.raise_for_status.return_value = None
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.post.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        fc = await aq_service.get_forecast(12.97, 77.59, "fake-key", hours=12)

    assert len(fc.forecast_hours) == 1
    assert fc.forecast_hours[0].dominant_pollutant == "pm10"


@pytest.mark.asyncio
async def test_history_graceful_degradation_on_403() -> None:
    req = httpx.Request("POST", "https://airquality.googleapis.com/v1/history:lookup")
    resp = httpx.Response(403, request=req)
    mock_resp = MagicMock()
    mock_resp.raise_for_status.side_effect = httpx.HTTPStatusError("403", request=req, response=resp)
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.post.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        hist = await aq_service.get_history(28.61, 77.20, "fake-key")

    assert hist.available is False
    assert hist.hours == []
    assert hist.limitation_note is not None


@pytest.mark.asyncio
async def test_geocoding_search_and_error_handling() -> None:
    sample_geo = {
        "status": "OK",
        "results": [
            {
                "place_id": "abc123",
                "formatted_address": "Bengaluru, Karnataka, India",
                "address_components": [{"long_name": "Bengaluru", "types": ["locality"]}],
                "geometry": {"location": {"lat": 12.9716, "lng": 77.5946}},
                "types": ["locality"],
            }
        ],
    }
    mock_resp = MagicMock()
    mock_resp.json.return_value = sample_geo
    mock_resp.raise_for_status.return_value = None
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.geocoding.httpx.AsyncClient", return_value=mock_client):
        res = await geo_service.search_locations("Bengaluru", "fake-key")

    assert len(res) == 1
    assert res[0]["name"] == "Bengaluru"
    assert res[0]["latitude"] == 12.9716
