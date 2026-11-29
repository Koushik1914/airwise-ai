"""Unit tests for Open-Meteo Air Quality and Geocoding services using HTTP mocks."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest

from app.core import cache as cache_module
from app.core.exceptions import AirQualityUnavailableError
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

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        result = await aq_service.get_current_conditions(28.6139, 77.2090)

    assert result.overall_aqi == 185
    assert result.overall_category == "Unhealthy"
    assert result.dominant_pollutant == "pm25"
    assert result.is_estimate is True
    assert "Open-Meteo" in result.data_source
    assert len(result.pollutants) == 6
    assert result.pollutants[0].dominant_pollutant is True

    # Second call should hit cache without another HTTP call
    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        cached = await aq_service.get_current_conditions(28.6139, 77.2090)
    assert cached.overall_aqi == 185
    assert mock_client.get.call_count == 1


@pytest.mark.asyncio
async def test_current_conditions_http_error_raises_domain_error() -> None:
    req = httpx.Request("GET", "https://air-quality-api.open-meteo.com/v1/air-quality")
    resp = httpx.Response(503, request=req)
    mock_resp = MagicMock()
    mock_resp.raise_for_status.side_effect = httpx.HTTPStatusError("503", request=req, response=resp)

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(AirQualityUnavailableError, match="503"):
            await aq_service.get_current_conditions(28.6139, 77.2090)


@pytest.mark.asyncio
async def test_forecast_and_history_parsing() -> None:
    mock_resp = MagicMock()
    mock_resp.json.return_value = _sample_open_meteo_payload()
    mock_resp.raise_for_status.return_value = None

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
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

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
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

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        res = await geo_service.search_locations("Bengaluru")

    assert len(res) == 1
    assert res[0]["name"] == "Bengaluru"
    assert res[0]["formatted_address"] == "Bengaluru, Karnataka, India"

    # Cached hit does not trigger another GET
    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        cached = await geo_service.search_locations("Bengaluru")
    assert len(cached) == 1
    assert mock_client.get.call_count == 1


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("us_aqi", "expected_cat"),
    [
        (25, "Good"),
        (75, "Moderate"),
        (125, "Unhealthy for Sensitive Groups"),
        (175, "Unhealthy"),
        (250, "Very Unhealthy"),
        (350, "Hazardous"),
    ],
)
async def test_aqi_band_classifications(us_aqi: int, expected_cat: str) -> None:
    from app.core.constants import US_AQI_BANDS, US_AQI_HAZARDOUS

    assert aq_service._classify_band(us_aqi, US_AQI_BANDS, US_AQI_HAZARDOUS) == expected_cat


@pytest.mark.asyncio
async def test_open_meteo_retries_then_succeeds() -> None:
    ok_resp = MagicMock()
    ok_resp.json.return_value = _sample_open_meteo_payload()
    ok_resp.raise_for_status.return_value = None

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.side_effect = [httpx.ReadTimeout("timeout"), ok_resp]

    with (
        patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client),
        patch("app.services.air_quality.asyncio.sleep", new=AsyncMock()),
    ):
        result = await aq_service.get_current_conditions(19.076, 72.8777)

    assert result.overall_aqi == 185
    assert mock_client.get.call_count == 2


@pytest.mark.asyncio
async def test_open_meteo_400_and_malformed_json_errors() -> None:
    req = httpx.Request("GET", "https://air-quality-api.open-meteo.com/v1/air-quality")
    resp_400 = httpx.Response(400, request=req)
    mock_resp_400 = MagicMock()
    mock_resp_400.raise_for_status.side_effect = httpx.HTTPStatusError("400", request=req, response=resp_400)

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp_400

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(AirQualityUnavailableError, match="400"):
            await aq_service.get_current_conditions(20.0, 77.0)
    # 400 is non-retried, should call only once
    assert mock_client.get.call_count == 1

    # Non-dict JSON payload
    bad_payload_resp = MagicMock()
    bad_payload_resp.json.return_value = ["unexpected-list"]
    bad_payload_resp.raise_for_status.return_value = None
    mock_client.get.reset_mock()
    mock_client.get.side_effect = None
    mock_client.get.return_value = bad_payload_resp
    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(AirQualityUnavailableError, match="Malformed"):
            await aq_service.get_current_conditions(21.0, 78.0)

    # Unexpected generic error
    mock_client.get.side_effect = ValueError("boom")
    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(AirQualityUnavailableError):
            await aq_service.get_current_conditions(22.0, 79.0)


@pytest.mark.asyncio
async def test_forecast_retry_exhaustion_and_empty_pollutants() -> None:
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.side_effect = httpx.ConnectError("network down")

    with (
        patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client),
        patch("app.services.air_quality.asyncio.sleep", new=AsyncMock()),
    ):
        with pytest.raises(AirQualityUnavailableError):
            await aq_service.get_forecast(23.0, 79.0)

    # Empty pollutant concentrations return fallback "Moderate" defaults cleanly
    minimal_payload = {"current": {}, "hourly": {"time": ["2026-11-29T00:00"], "us_aqi": [0], "european_aqi": [None]}}
    ok_resp = MagicMock()
    ok_resp.json.return_value = minimal_payload
    ok_resp.raise_for_status.return_value = None
    mock_client.get.side_effect = None
    mock_client.get.return_value = ok_resp

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        cur = await aq_service.get_current_conditions(24.0, 80.0)
        fc = await aq_service.get_forecast(24.0, 80.0, hours=12)

    assert cur.overall_aqi is None
    assert cur.dominant_pollutant is None
    assert all(p.concentration is None for p in cur.pollutants)
    assert len(fc.forecast_hours) == 1


@pytest.mark.asyncio
async def test_geocoding_coordinates_invalid_items_and_errors() -> None:
    coords_res = await geo_service.search_locations("28.6139, 77.2090")
    assert len(coords_res) == 1
    assert coords_res[0]["latitude"] == 28.6139

    out_of_range = await geo_service.search_locations("99.0, 77.0")
    assert out_of_range == []

    # Invalid item in Open-Meteo results (missing coordinates / bad coordinates) should be skipped
    sample_geo = {
        "results": [
            {"name": "InvalidNoLat", "longitude": 77.0},
            {"name": "InvalidRange", "latitude": 120.0, "longitude": 77.0},
            "not-a-dict",
            {"id": 1, "name": "Delhi", "country": "India", "latitude": 28.61, "longitude": 77.2},
        ]
    }
    mock_resp = MagicMock()
    mock_resp.json.return_value = sample_geo
    mock_resp.raise_for_status.return_value = None
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        filtered = await geo_service.search_locations("Delhi")
    assert len(filtered) == 1
    assert filtered[0]["name"] == "Delhi"

    # HTTP error returns [] gracefully
    req = httpx.Request("GET", "https://geocoding-api.open-meteo.com/v1/search")
    err_resp = httpx.Response(502, request=req)
    mock_resp.raise_for_status.side_effect = httpx.HTTPStatusError("502", request=req, response=err_resp)
    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        assert await geo_service.search_locations("Mumbai") == []

    # Unexpected error returns [] gracefully
    mock_client.get.side_effect = RuntimeError("timeout")
    with patch("app.core.http_client.httpx.AsyncClient", return_value=mock_client):
        assert await geo_service.search_locations("Chennai") == []


@pytest.mark.asyncio
async def test_shared_http_client_lifecycle() -> None:
    from app.core import http_client

    await http_client.init_http_client()
    async with http_client.get_http_client() as client_a:
        async with http_client.get_http_client() as client_b:
            assert client_a is client_b
    await http_client.close_http_client()
    await http_client.close_http_client()
