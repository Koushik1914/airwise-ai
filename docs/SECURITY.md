# AirWise AI — Security Controls

## Credential & Key Isolation

- **Server-Side Gemini Key:** `GEMINI_API_KEY` is loaded server-side via `pydantic-settings` from `.env` / hosting environment secrets and never exposed by any backend endpoint, frontend bundle, or log record.
- **Zero Client Secrets:** Open-Meteo Air Quality, Open-Meteo Geocoding, and Leaflet OpenStreetMap require zero client API keys, eliminating browser-side credential exposure.
- **Secret Hygiene:** `.env` and `.env.local` are listed in `.gitignore`. `.env.example` contains placeholder values only.

## Input Validation & API Hardening

- **Schema Validation:** All request bodies and query parameters are strictly validated with Pydantic v2 (`max_length`, coordinate bounds `lat` ∈ [-90, 90], `lon` ∈ [-180, 180]).
- **Prompt Injection Defense:** `backend/app/core/security.py` strips HTML and rejects instruction-override payloads (`ignore previous instructions`, `jailbreak`, `<script`, `{{...}}`, `[INST]`).
- **Rate Limiting:** `slowapi` enforces configurable per-IP limits (`RATE_LIMIT_PER_MINUTE=30`).
- **SSRF Protection:** `validate_external_url()` restricts URLs to `http`/`https` and blocks private/loopback/link-local IP ranges; backend services only contact `air-quality-api.open-meteo.com`, `geocoding-api.open-meteo.com`, and `generativelanguage.googleapis.com`.
- **Security Headers:** Middleware sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cache-Control: no-store`.
- **Safe Error Handling:** Global exception handler returns generic error payloads without stack traces.
- **Container Hardening:** `backend/Dockerfile` runs Uvicorn under a dedicated non-root `appuser` (UID 1000).
