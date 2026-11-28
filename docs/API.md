# AirWise AI — REST API Reference

Base URL (local): `http://localhost:8080`

## Endpoints

### `GET /health`
Returns backend liveness status, version, and UTC timestamp.

### `GET /api/locations/search?q={query}`
Queries Google Geocoding API (cached 1 hour) and returns normalized `LocationResult[]` objects (`place_id`, `name`, `formatted_address`, `latitude`, `longitude`).

### `GET /api/air-quality/current?lat={lat}&lon={lon}`
Calls Google Air Quality API `currentConditions:lookup`, preferring Indian CPCB (`ind_cpcb`) when available and falling back to Universal AQI (`uaqi`) without mixing scales. Returns `AirQualityData` with `is_estimate: true`.

### `GET /api/air-quality/forecast?lat={lat}&lon={lon}&hours={1..96}`
Calls Google Air Quality API `forecast:lookup` and returns `AirQualityForecast` hourly projections.

### `GET /api/air-quality/history?lat={lat}&lon={lon}&hours={1..720}`
Calls Google Air Quality API `history:lookup`. Returns `available: false` with a transparent `limitation_note` if the endpoint returns an authorization or billing error.

### `POST /api/assistant/chat`
Body: `{ message, history, user_profile, air_quality, language }` (`en` | `hi` | `te` | `ta`). Sanitizes inputs against prompt injection, grounds Gemini in the supplied environmental context, and returns `{ response, recommendations, is_fallback }`.

### `POST /api/routine/generate`
Body: `{ profile, latitude, longitude, forecast_hours }`. Fetches live conditions + forecast and generates a structured `DailyRoutine` timeline identifying relatively lower-pollution windows.

### `POST /api/indoor/recommendations`
Body: `{ profile, latitude, longitude }`. Generates categorized `IndoorRecommendation[]` (`no_cost`, `low_cost`, `equipment`), excluding ozone generators.

### `POST /api/impact/calculate`
Body: `{ calculation: { current_mode, alternative_mode, daily_distance_km, travel_days_per_month, vehicle_occupancy }, language }`. Computes deterministic CO2e savings and returns `{ result, explanation, language }`.

### `POST /api/community/recommendations`
Body: `{ profile, latitude, longitude, community_type }`. Generates collective action plans (`Recommendation[]`) tailored to `residential`, `apartment_association`, `school`, `office`, or `local_commuters`.
