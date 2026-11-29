"""Centralized domain constants, external API endpoints, AQI bands, and limits."""
from __future__ import annotations

from typing import Final

# ── External API Endpoints ───────────────────────────────────────────────────
OPEN_METEO_AIR_QUALITY_URL: Final[str] = "https://air-quality-api.open-meteo.com/v1/air-quality"
OPEN_METEO_GEOCODING_URL: Final[str] = "https://geocoding-api.open-meteo.com/v1/search"
OPEN_METEO_DATA_SOURCE: Final[str] = "Open-Meteo Air Quality API (CAMS / modeled estimate)"

# ── Network & Retry Policy ───────────────────────────────────────────────────
DEFAULT_HTTP_TIMEOUT_SECONDS: Final[float] = 15.0
GEOCODING_HTTP_TIMEOUT_SECONDS: Final[float] = 10.0
GEMINI_TIMEOUT_MS: Final[int] = 30_000
MAX_HTTP_RETRIES: Final[int] = 2
RETRY_BACKOFF_SECONDS: Final[float] = 0.25

# ── Cache Settings ───────────────────────────────────────────────────────────
DEFAULT_CACHE_TTL_SECONDS: Final[int] = 300
DEFAULT_CACHE_MAX_SIZE: Final[int] = 1000
GEOCODING_CACHE_TTL_SECONDS: Final[int] = 3600
GEOCODING_CACHE_MAX_SIZE: Final[int] = 500

# ── Validation & Security Limits ─────────────────────────────────────────────
MAX_USER_MESSAGE_CHARS: Final[int] = 2000
MAX_SYSTEM_CONTEXT_CHARS: Final[int] = 8000
MAX_QUERY_CHARS: Final[int] = 200
MAX_REQUEST_BODY_BYTES: Final[int] = 65_536  # 64 KB
MAX_FORECAST_HOURS: Final[int] = 96
MAX_HISTORY_HOURS: Final[int] = 168

# ── Supported Languages ──────────────────────────────────────────────────────
SUPPORTED_LANGUAGES: Final[dict[str, str]] = {
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil",
}

# ── AQI Classifications (Table-Driven) ───────────────────────────────────────
# Each tuple: (upper_inclusive_bound, category_label)
US_AQI_BANDS: Final[tuple[tuple[int, str], ...]] = (
    (50, "Good"),
    (100, "Moderate"),
    (150, "Unhealthy for Sensitive Groups"),
    (200, "Unhealthy"),
    (300, "Very Unhealthy"),
)
US_AQI_HAZARDOUS: Final[str] = "Hazardous"

EUROPEAN_AQI_BANDS: Final[tuple[tuple[int, str], ...]] = (
    (20, "Good"),
    (40, "Fair"),
    (60, "Moderate"),
    (80, "Poor"),
    (100, "Very Poor"),
)
EUROPEAN_AQI_EXTREME: Final[str] = "Extremely Poor"

# ── Pollutant Reference Metadata ─────────────────────────────────────────────
# (open_meteo_key, code, display_name, full_name, reference_threshold_ugm3)
POLLUTANT_METADATA: Final[tuple[tuple[str, str, str, str, float], ...]] = (
    ("pm2_5", "pm25", "PM2.5", "Fine Particulate Matter (<2.5 µm)", 35.0),
    ("pm10", "pm10", "PM10", "Inhalable Particulate Matter (<10 µm)", 150.0),
    ("nitrogen_dioxide", "no2", "NO2", "Nitrogen Dioxide", 100.0),
    ("ozone", "o3", "O3", "Ground-level Ozone", 100.0),
    ("carbon_monoxide", "co", "CO", "Carbon Monoxide", 4000.0),
    ("sulphur_dioxide", "so2", "SO2", "Sulfur Dioxide", 40.0),
)

# ── Security Headers & CSP ───────────────────────────────────────────────────
CONTENT_SECURITY_POLICY: Final[str] = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: https://*.tile.openstreetmap.org; "
    "connect-src 'self'; "
    "font-src 'self' data:; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "frame-ancestors 'none'"
)
