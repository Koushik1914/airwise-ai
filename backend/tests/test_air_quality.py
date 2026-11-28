"""Unit tests for Open-Meteo Air Quality and Geocoding services using HTTP mocks."""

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


def _sample_open_meteo_payload() -> dict:
    times = [f"2026-11-28T{h:02d}:00" for h in range(24)] + [f"2026-11-29T{h:02d}:00" for h in range(24)]
    return {
        "current": {
            "time": "2026-11-28T14:30",
            "us_aqi": 185,
            "european_aqi": 92,
            "pm10": 110.0,
            "pm2_5": 98.5,
            "carbon_monoxide": 950.0,
            "nitrogen_dioxide": 24.0,
            "sulphur_dioxide": 18.0,
            "ozone": 65.0,
        },
        "hourly": {
            "time": times,
            "us_aqi": [150 + (i % 40) for i in range(48)],
            "european_aqi": [70 + (i % 20) for i in range(48)],
            "pm10": [80.0 for _ in range(48)],
            "pm2_5": [60.0 for _ in range(48)],
            "carbon_monoxide": [600.0 for _ in range(48)],
            "nitrogen_dioxide": [20.0 for _ in range(48)],
            "sulphur_dioxide": [12.0 for _ in range(48)],
            "ozone": [55.0 for _ in range(48)],
        },
    }


@pytest.mark.asyncio
async def test_current_conditions_parses_open_meteo_and_caches() -> None:
    mock_resp = MagicMock()
    mock_resp.json.return_value = _sample_open_meteo_payload()
    mock_resp.raise_for_status.return_value = None

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        result = await aq_service.get_current_conditions(28.6139, 77.2090)

    assert result.overall_aqi == 185
    assert result.overall_category == "Unhealthy"
    assert result.dominant_pollutant == "pm25"
    assert result.is_estimate is True
    assert "Open-Meteo" in result.data_source
    assert len(result.pollutants) == 6
    assert result.pollutants[0].dominant_pollutant is True

    # Second call should hit cache without another HTTP call
    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        cached = await aq_service.get_current_conditions(28.6139, 77.2090)
    assert cached.overall_aqi == 185
    assert mock_client.get.call_count == 1


@pytest.mark.asyncio
async def test_current_conditions_http_error_raises_runtime_error() -> None:
    req = httpx.Request("GET", "https://air-quality-api.open-meteo.com/v1/air-quality")
    resp = httpx.Response(503, request=req)
    mock_resp = MagicMock()
    mock_resp.raise_for_status.side_effect = httpx.HTTPStatusError("503", request=req, response=resp)

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(RuntimeError, match="503"):
            await aq_service.get_current_conditions(28.6139, 77.2090)


@pytest.mark.asyncio
async def test_forecast_and_history_parsing() -> None:
    mock_resp = MagicMock()
    mock_resp.json.return_value = _sample_open_meteo_payload()
    mock_resp.raise_for_status.return_value = None

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        fc = await aq_service.get_forecast(12.97, 77.59, hours=24)
        hist = await aq_service.get_history(12.97, 77.59, hours=24)

    assert len(fc.forecast_hours) == 24
    assert len(hist.hours) == 24
    assert hist.available is True


@pytest.mark.asyncio
async def test_history_graceful_degradation_on_error() -> None:
    req = httpx.Request("GET", "https://air-quality-api.open-meteo.com/v1/air-quality")
    resp = httpx.Response(500, request=req)
    mock_resp = MagicMock()
    mock_resp.raise_for_status.side_effect = httpx.HTTPStatusError("500", request=req, response=resp)

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.air_quality.httpx.AsyncClient", return_value=mock_client):
        hist = await aq_service.get_history(28.61, 77.20)

    assert hist.available is False
    assert hist.hours == []
    assert hist.limitation_note is not None


@pytest.mark.asyncio
async def test_open_meteo_geocoding_search() -> None:
    sample_geo = {
        "results": [
            {
                "id": 1277333,
                "name": "Bengaluru",
                "admin1": "Karnataka",
                "country": "India",
                "latitude": 12.97194,
                "longitude": 77.59369,
                "feature_code": "PPLA",
            }
        ]
    }
    mock_resp = MagicMock()
    mock_resp.json.return_value = sample_geo
    mock_resp.raise_for_status.return_value = None
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.geocoding.httpx.AsyncClient", return_value=mock_client):
        res = await geo_service.search_locations("Bengaluru")

    assert len(res) == 1
    assert res[0]["name"] == "Bengaluru"
    assert res[0]["formatted_address"] == "Bengaluru, Karnataka, India"
    assert res[0]["latitude"] == 12.97194
