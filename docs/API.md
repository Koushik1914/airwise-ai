# AirWise AI — REST API Reference

Base URL (local): `http://localhost:8080`

## Endpoints

### `GET /health`
Returns backend liveness status, version, and UTC timestamp.

### `GET /api/locations/search?q={query}`
Queries **Open-Meteo Geocoding API** (cached 1 hour) and returns normalized `LocationResult[]` objects (`place_id`, `name`, `formatted_address`, `latitude`, `longitude`).

### `GET /api/air-quality/current?lat={lat}&lon={lon}`
Calls **Open-Meteo Air Quality API** and returns current `US AQI (EPA)` (`us_aqi`) and `European AQI` (`european_aqi`) without mixing standards, plus `PM2.5`, `PM10`, `NO2`, `O3`, `CO`, and `SO2` concentrations, dominant pollutant, tailored health guidance, and `is_estimate: true`.

### `GET /api/air-quality/forecast?lat={lat}&lon={lon}&hours={1..96}`
Returns hourly `AirQualityForecast` projections from Open-Meteo.

### `GET /api/air-quality/history?lat={lat}&lon={lon}&hours={1..168}`
Returns past hourly `AirQualityHistory` observations from Open-Meteo (`available: true` when retrieved, degrading gracefully on network errors).

### `POST /api/assistant/chat`
Body: `{ message, history, user_profile, air_quality, language }` (`en` | `hi` | `te` | `ta`). Sanitizes inputs against prompt injection, grounds **Google Gemini (`gemini-3.1-flash-lite`)** in live environmental context, and returns `{ response, recommendations, is_fallback }`.

### `POST /api/routine/generate`
Body: `{ profile, latitude, longitude, forecast_hours }`. Fetches live conditions + forecast and generates a structured `DailyRoutine` timeline via Gemini identifying relatively lower-pollution windows.

### `POST /api/indoor/recommendations`
Body: `{ profile, latitude, longitude }`. Generates categorized `IndoorRecommendation[]` (`no_cost`, `low_cost`, `equipment`) via Gemini, excluding ozone generators.

### `POST /api/impact/calculate`
Body: `{ calculation: { current_mode, alternative_mode, daily_distance_km, travel_days_per_month, vehicle_occupancy }, language }`. Computes deterministic CO2e savings and returns `{ result, explanation, language }` with a Gemini summary.

### `POST /api/community/recommendations`
Body: `{ profile, latitude, longitude, community_type }`. Generates collective action plans (`Recommendation[]`) via Gemini tailored to `residential`, `apartment_association`, `school`, `office`, or `local_commuters`.
