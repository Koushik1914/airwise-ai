# AirWise AI — Phase 2 Code Quality Report

## 1. Refactoring & Structural Improvements

### Backend (`backend/app/`)
- **Centralized Domain Constants (`app/core/constants.py`):** Consolidated external Open-Meteo endpoints, HTTP/Gemini timeouts (`15.0s` / `10.0s` / `30,000 ms`), retry policy (`MAX_HTTP_RETRIES = 2`), cache capacities (`1000` / `500`), request/query/message bounds (`MAX_REQUEST_BODY_BYTES = 65_536`), supported languages, table-driven `US_AQI_BANDS` / `EUROPEAN_AQI_BANDS`, `POLLUTANT_METADATA`, and the production `CONTENT_SECURITY_POLICY`.
- **Typed Domain Exception Hierarchy (`app/core/exceptions.py`):** Introduced `AirWiseError`, `ExternalServiceError`, `AirQualityUnavailableError`, `GeminiServiceError`, and `ValidationDomainError`, mapped centrally in `app/main.py` instead of raising raw `RuntimeError`.
- **Shared HTTP Connection Pooling (`app/core/http_client.py`):** Managed a shared pooled `httpx.AsyncClient` via FastAPI `lifespan`, eliminating per-request socket setup overhead while preserving graceful fallback in unit tests.
- **Deduplicated Router & Service Logic:**
  - Extracted `app/services/context_service.py` (`get_optional_air_quality_context`, `get_optional_forecast_context`), removing identical air-quality error-handling blocks duplicated across `routine.py`, `indoor.py`, and `community.py`.
  - Refactored `air_quality.py` into focused helpers (`_classify_band`, `_build_indexes`, `_build_pollutants`, `_build_health_recommendations`, `_request_open_meteo_once`, `_parse_hourly_entry`), replacing imperative `if/elif` chains with table-driven lookups and eliminating all `# type: ignore` workarounds.
  - Refactored `gemini_service.py` (`_strip_code_fences`, `_extract_json_substring`, `_generate_structured`) and `geocoding.py` (`_normalize_geocoding_item` with coordinate bounds checks, `_fetch_geocoding_results`).
- **Configuration Cleanup (`app/core/config.py`, `backend/pyproject.toml`):** Removed unused Google Maps/AQ keys, added explicit `https://airwise-ai-lemon.vercel.app` CORS allowlist entry, configured strict `[tool.mypy]` rules, and kept `app/schemas/user.py` explicit (`Field(default=None, ...)`).

### Frontend (`frontend/src/`)
- **Separated Concerns & Eliminated Lint Warnings:** Extracted `variants.ts` (`buttonVariants`, `badgeVariants`), `appContextStore.ts` + `hooks/useApp.ts`, and unexported local component arrays (`TRANSPORT_OPTIONS`), eliminating all 4 `react(only-export-components)` warnings.
- **Eliminated Effect Cascading Renders:** Moved synchronous `setState` calls out of effect bodies in `LocationSearch.tsx`, `useAirQuality.ts`, `IndoorAdvisorPage.tsx`, and `CommunityPage.tsx`, resolving all 4 `react(set-state-in-effect)` warnings.
- **Shared Constants & Typed Errors:** Extracted `lib/constants.ts` (`DEFAULT_LOCATION`, `DEFAULT_USER_PROFILE`, `POPULAR_CITIES`, `COMMUNITY_TYPES`, `QUICK_QUESTIONS`, `selectPrimaryIndex`) and `services/errors.ts` (`ApiError`, `toUserErrorMessage`).
- **Proper Request Cancellation:** Wired caller `AbortSignal` into `fetchWithError` (`services/api.ts`) and connected `useAirQuality.ts` & `LocationSearch.tsx` abort controllers cleanly.
- **Dead Code Removal & Formatting:** Deleted unused Vite starter artifacts (`ThemeContext.tsx`, `App.css`, `hero.png`, `react.svg`, `icons.svg`) and added Prettier (`.prettierrc` + `npm run format:check`).

---

## 2. Verification Metrics (Baseline vs. Phase 2)

| Check | Baseline | Phase 2 Verified Result |
|---|---|---|
| Backend `ruff check app tests` | 0 errors | **0 errors** (All checks passed) |
| Backend `mypy app tests` | 1 error (`air_quality.py:148`) + ignores | **0 errors** across 38 files |
| Backend `radon cc app` Max CC | `C (12)` (`_build_hourly_list`), `C (11)` (`_safe_json_parse`) | **Zero C/D/E/F blocks** (`radon cc app -s -n C` empty) |
| Backend `radon cc app -a` Avg CC | `A (2.85)` | **`A (2.61)`** across 123 blocks |
| Backend `vulture app --min-confidence 80` | 2 warnings (`cls` params) | **0 unused symbols** |
| Frontend `tsc -b --noEmit` | 0 errors | **0 errors** |
| Frontend `oxlint` | 0 errors, **8 warnings** | **0 errors, 0 warnings** (61 files, 116 rules) |
| Frontend `prettier --check` | Not configured | **0 formatting issues** |
