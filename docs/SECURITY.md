# AirWise AI — Security Controls (Phase 2 Hardened)

## 1. Dependency & Supply-Chain Security
- Upgraded Python dependencies in `requirements.txt` and `backend/requirements.txt`:
  - `fastapi==0.165.0`
  - `starlette==1.10.0` (resolves `0.41.3` CVEs)
  - `python-dotenv==1.2.4` (resolves `PYSEC-2026-2270`)
  - `pytest==9.2.0` (resolves `PYSEC-2026-1845`)
  - `setuptools>=84.1.0`
- **Verified Scans:** `pip-audit -r backend/requirements.txt` -> **No known vulnerabilities found**; `bandit -r app -ll -ii` -> **0 issues** (`2,144` Python LOC); `npm audit --audit-level=moderate` -> **0 vulnerabilities**.

## 2. Credential & Key Isolation
- **Server-Side Gemini Key:** `GEMINI_API_KEY` is loaded server-side via `pydantic-settings` and never exposed by any backend endpoint, frontend bundle, or log record.
- **Zero Client Secrets:** Open-Meteo Air Quality, Open-Meteo Geocoding, and Leaflet/OpenStreetMap require zero client API keys.
- **Secret Hygiene:** `.env` and `.env.local` are gitignored; repository secret scan found `0` exposed keys.

## 3. Input Validation, Size Limits & API Hardening
- **Request Size Enforcement:** FastAPI middleware in `backend/app/main.py` enforces `MAX_REQUEST_BODY_BYTES = 65_536` (`64 KB`) and rejects oversized payloads with HTTP **`413 Payload Too Large`** (verified live on production).
- **Schema Validation:** All request bodies and query parameters are strictly validated with Pydantic v2 (`max_length`, coordinate bounds `lat` ∈ `[-90, 90]`, `lon` ∈ `[-180, 180]`).
- **Prompt Injection Defense:** `backend/app/core/security.py` strips HTML, enforces length caps (`2000` user / `8000` context chars), and rejects instruction-override payloads (`ignore previous instructions`, `jailbreak`, `<script`, `{{...}}`, `[INST]`) with HTTP **`400`** (verified live on production).
- **Rate Limiting & Bounded Retries:** `slowapi` enforces per-IP limits (`RATE_LIMIT_PER_MINUTE=30`); upstream HTTP calls cap retries (`MAX_HTTP_RETRIES=2`) on 5xx/429/network errors only.
- **SSRF Protection:** `validate_external_url()` restricts URLs to `http`/`https` and blocks private/loopback/link-local IP ranges.

## 4. Production HTTP & Static Edge Security Headers
Both FastAPI middleware (`backend/app/main.py`) and Vercel CDN route rules (`vercel.json` matching static/SPA routes before `{ "handle": "filesystem" }`) enforce:
- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.tile.openstreetmap.org; font-src 'self' data:; connect-src 'self' https://air-quality-api.open-meteo.com https://geocoding-api.open-meteo.com; object-src 'none'; frame-ancestors 'none'; base-uri 'self'`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` (restricted microphone/camera, geolocation limited to self on SPA)
- `Cache-Control: no-store` on dynamic API responses

## 5. Runtime Container Hardening
- `backend/Dockerfile` runs Uvicorn under a dedicated non-root `appuser` (UID `1000`).
- Global exception handlers return generic error messages without internal stack traces or third-party key details.
