# AirWise AI — Performance & Efficiency Report

## 1. Backend Efficiency Architecture
- **Shared Pooled `httpx.AsyncClient` (`app/core/http_client.py`):** Initialized once in FastAPI `lifespan` with connection keep-alive pooling (`timeout=15.0s`, `max_connections=20`, `max_keepalive_connections=10`), preventing repeated TLS handshakes on concurrent Open-Meteo requests.
- **Two-Tier Bounded TTL Caching (`app/core/cache.py`):** Thread-safe `cachetools.TTLCache` stores Open-Meteo AQI conditions (`maxsize=1000`, `ttl=300s`) and Open-Meteo Geocoding queries (`maxsize=500`, `ttl=3600s`) keyed by rounded coordinates (`4` decimals) and normalized queries.
- **Bounded Retries:** `_fetch_open_meteo` retries only transient `5xx`/`429`/timeout errors up to `MAX_HTTP_RETRIES = 2` with short linear backoff (`0.25s`, `0.5s`) and exits immediately on `4xx` client errors.
- **Optional Environmental Context Graceful Degradation (`app/services/context_service.py`):** Shared async loader isolates external AQI failures from blocking Gemini routine/indoor/community endpoints.
- **Model Selection:** Uses lightweight `gemini-3.1-flash-lite` exclusively for runtime GenAI tasks, minimizing inference latency and quota footprint.

## 2. Frontend Bundle & Client Optimization
- **Code-Splitting & Lazy Routing (`frontend/src/App.tsx`, `vite.config.ts`):** All secondary pages are lazy-loaded; Leaflet (`maps`) and Recharts (`charts`) are split into dedicated vendor chunks so initial route scripts remain compact.
- **Production `dist/` Footprint:** **`1,173.5 KB`** total uncompressed build output (`dist/index.html` `0.98 kB`, `maps` `148.47 kB` / `43.23 kB` gzip, `vendor` `395.10 kB` / `127.85 kB` gzip, `charts` `465.61 kB` / `130.78 kB` gzip, Vite build time `~1.06s`).
- **Request Deduplication & Cancellation:**
  - `LocationSearch.tsx` debounces queries (`350ms`) and aborts superseded in-flight searches via `AbortController`.
  - `useAirQuality.ts` fetches current conditions, 24h forecast, and 24h history in parallel via `Promise.allSettled`, caches responses client-side for 5 minutes, and forwards `AbortSignal` into `services/api.ts`.

## 3. Measured Live Production Latencies (`https://airwise-ai-lemon.vercel.app`)
Measured directly via HTTP probes on the deployed Vercel production alias:

| Endpoint | HTTP Status | Observed Latency |
|---|---|---|
| `GET /` (Static SPA HTML + Security Headers) | `200 OK` | `620.4 ms` (down from `1,048 ms` baseline) |
| `GET /health` (FastAPI ASGI serverless) | `200 OK` | `684.2 ms` (down from `885 ms` baseline) |
| `GET /api/locations/search?q=Delhi` | `200 OK` | `986.4 ms` (down from `1,147 ms` baseline) |
| `GET /api/air-quality/current?lat=28.6139&lon=77.209` | `200 OK` | `995.5 ms` (down from `1,312 ms` baseline) |
