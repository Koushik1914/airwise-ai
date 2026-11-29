# AirWise AI — Phase 2 Baseline Engineering Audit

**Baseline Commit:** `6d0bee985f110c48b86f6098c721231ae019c0a6` (tagged `baseline-attempt1`)  
**Repository Size:** `1,519.18 KB` (`~1.48 MB`, 136+ tracked files)  
**Source LOC:** `2,672` Python LOC (`api/`, `backend/app/`, `backend/tests/`) · `4,728` TypeScript/TSX LOC (`frontend/src/`)  
**Production URL:** `https://airwise-ai-lemon.vercel.app`

---

## 1. Baseline Tool Measurements

| Metric | Baseline Measurement |
|---|---|
| Official Evaluation Score (Attempt 1) | `96.81/100` (Code Quality `89`, Security `99`, Efficiency `100`, Testing `97`, Accessibility `99`, Problem Alignment `100`) |
| Backend Ruff (`ruff check app tests`) | `0` errors |
| Backend MyPy (`mypy app --ignore-missing-imports`) | `1` error (`app/services/air_quality.py:148`) + 8 `# type: ignore` comments |
| Backend Radon Cyclomatic Complexity | Average `A (2.85)` · Hotspots: `_build_hourly_list` `C (12)`, `_safe_json_parse` `C (11)`, `get_current_conditions` `B (10)` |
| Backend Bandit (`bandit -r app`) | `0` issues |
| Backend Vulture (`--min-confidence 80`) | `2` items (`cls` parameter in Pydantic `@field_validator` in `config.py`) |
| Backend `pip-audit` | `18` known vulnerabilities across `starlette 0.41.3`, `python-dotenv 1.0.1`, `pytest 8.3.4` |
| Backend Pytest Coverage | `26 passed` · Line coverage: `86.2%` (`1,030` stmts, `142` missed) · Branch coverage: `83%` (`148` branches, `47` partial/missed) |
| Frontend `tsc -b --noEmit` | `0` errors |
| Frontend `oxlint` | `0` errors, `8` warnings (`set-state-in-effect`, `only-export-components`) |
| Frontend Vitest Coverage | `5` files, `12 passed` · `65.76%` stmts, `57.45%` branches, `67.99%` lines |
| Frontend `npm audit` | `0` vulnerabilities |
| Frontend Production `dist/` Size | `1,176.71 KB` uncompressed (`maps` 148.47 kB, `vendor` 395.10 kB, `charts` 465.61 kB) |
| Live Vercel Response Times & Headers | `/` `200` (`1,048 ms`, `CSP: False`, `XCTO: None`, `XFO: None`) · `/health` `200` (`885 ms`) · `/api/air-quality/current` `200` (`1,312 ms`) · `/api/locations/search` `200` (`1,147 ms`) |

---

## 2. Prioritized Engineering Findings

| # | Issue | Severity | File & Line | Technical Explanation | Proposed Correction | Expected Benefit | Regression Risk |
|---|---|---|---|---|---|---|---|
| 1 | Vulnerable Python dependencies | High | `backend/requirements.txt:1,8,11` | `fastapi==0.115.6` pins `starlette==0.41.3` (multiple CVEs), `python-dotenv==1.0.1` (`PYSEC-2026-2270`), `pytest==8.3.4` (`PYSEC-2026-1845`). | Upgrade `fastapi`, `starlette`, `python-dotenv`, `pytest` and sync root `requirements.txt`. | Zero `pip-audit` CVEs; stronger Security score. | Low (verify full test suite + Vercel deploy). |
| 2 | Missing static CDN security headers & CSP | High | `vercel.json`, `backend/app/main.py:76` | Static routes (`/`, `/index.html`) lacked `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`. | Add `headers` rules in `vercel.json` and CSP + request body size limit (`64 KB`) in `main.py`. | Eliminates missing browser hardening on production HTML/JS. | Low (test Leaflet/OSM tiles & Vite assets against CSP). |
| 3 | Duplicated AQ context fetching across 3 routers | Medium | `backend/app/api/routine.py:34`, `indoor.py:35`, `community.py:36` | Identical `try/except RuntimeError` blocks fetch live conditions and construct fallback dicts across 3 endpoints. | Extract shared `get_optional_air_quality_context` helper in `services/air_quality.py` or `context_service.py`. | Eliminates code duplication; improves maintainability. | Low |
| 4 | High complexity & duplicated index/pollutant logic | Medium | `backend/app/services/air_quality.py:159,226`, `gemini_service.py:165` | `_build_hourly_list` (`CC 12`) and `get_current_conditions` (`CC 10`) duplicate index/pollutant building; `_safe_json_parse` (`CC 11`) mixes fence stripping and substring scanning; `mypy` flags `params` dict type at line 148. | Extract `_build_indexes`, `_build_pollutants`, `_classify_aqi_band`, `_extract_json_block`, and `_generate_structured`; fix `mypy` types & add shared pooled `httpx.AsyncClient` via FastAPI lifespan. | `mypy` 0 errors, all Radon blocks `A/B`, cleaner resource lifecycle. | Low |
| 5 | Leftover Google Maps config & raw `RuntimeError`s | Medium | `backend/app/core/config.py:19`, `services/air_quality.py:153` | Unused `GOOGLE_MAPS_API_KEY` / `GOOGLE_AIR_QUALITY_API_KEY` remain in `Settings`; services raise raw `RuntimeError` instead of domain exceptions; magic numbers scattered. | Centralize constants (`core/constants.py`) & domain exceptions (`core/exceptions.py`), clean `Settings`. | Stronger architecture, zero dead config, clearer error handling. | Low |
| 6 | Frontend lint warnings, dead starter files & broken `AbortSignal` | Medium | `frontend/src/hooks/useAirQuality.ts:48`, `ThemeContext.tsx`, `App.css`, `assets/*` | `useAirQuality` creates `AbortController` without passing `signal` to `api.ts`; `oxlint` reports 8 warnings (`set-state-in-effect`, `only-export-components`); unused Vite template assets (`hero.png`, `icons.svg`, `App.css`, `ThemeContext.tsx`) remain; duplicated `DEFAULT_PROFILE` & AQI index selectors. | Wire `AbortSignal` into `api.ts`, add centralized `normalizeApiError`, extract `lib/constants.ts`, remove dead files, fix all 8 `oxlint` warnings, add ESLint + Prettier config. | 0 lint warnings/errors, working request cancellation, smaller repo. | Low |
| 7 | Missing branch & UI edge-case test coverage | Medium | `backend/tests/*`, `frontend/src/tests/*` | Backend branch coverage is `83%` (error handlers, timeouts, 429, cache TTL, boundary values untested); frontend coverage is `65.76%` (`LocationSearch`, `ProfilePage`, `MapPage`, `Header`, `useLocation`, `api.ts` under-tested). | Add parameterized backend unit/integration tests and thorough frontend RTL + `axe-core` + E2E tests. | `>= 90%` backend coverage, `>= 85%` branch coverage, higher frontend logic coverage. | None |
| 8 | Minor accessibility & validation polish | Low | `Header.tsx`, `AssistantPage.tsx`, `MapPage.tsx`, `ImpactCalculatorPage.tsx` | Missing `Escape` close on header location popover, missing `aria-live="polite"` on AI response containers, missing `aria-invalid`/`aria-describedby` on numeric form inputs. | Add keyboard/ARIA enhancements and expand `axe-core` checks across all pages in light & dark mode. | Stronger WCAG 2.2 AA compliance. | None |
