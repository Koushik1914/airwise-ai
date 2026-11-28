# AirWise AI — Testing Report & Verification

## Executed Test Suites

### 1. Backend Unit & Integration Tests (`pytest`)
- **Command:** `pytest --cov=app --cov-report=term-missing`
- **Result:** **26 passed** (0 failed) across 4 test modules:
  - `backend/tests/test_calculations.py` (6 tests): emission factors, zero-emission active modes, carpooling occupancy division, Petrol Car → Metro savings, invalid mode error, boundary distances.
  - `backend/tests/test_air_quality.py` (5 tests): mocked Open-Meteo Air Quality current conditions (US AQI / European AQI + TTL cache), HTTP 503 error handling, 24h forecast & 24h history parsing, history error degradation, Open-Meteo Geocoding parsing.
  - `backend/tests/test_api.py` (8 tests): `/health` + security headers, invalid coordinate rejection (422), mocked current/history/location endpoints, prompt-injection rejection (400), impact calculation endpoint, routine & indoor endpoints.
  - `backend/tests/test_gemini_and_security.py` (7 tests): mocked `google-genai` SDK success paths (chat, routine, indoor, community, impact explanation), fallback behavior, JSON fence parsing, coordinate labeling, cache ops, SSRF & sanitization checks.
- **Measured Coverage:** **86% total** (1,030 statements, 142 missed; 100% on `emission_calculator.py`, `schemas/*`, `prompts/system_prompts.py`, `api/health.py`; 86% on `air_quality.py`; 82% on `gemini_service.py`).

### 2. Backend Static Analysis (`ruff`)
- **Command:** `ruff check app tests`
- **Result:** **All checks passed** (0 errors).

### 3. Frontend Unit, Integration & Accessibility Tests (`vitest` + `axe-core`)
- **Command:** `npm run test:coverage`
- **Result:** **5 test files passed, 12 tests passed**:
  - `Dashboard.test.tsx` (2 tests): AQI rendering & retry flow after API error.
  - `ImpactCalculator.test.tsx` (1 test): CO2e savings KPI cards, chart & Gemini summary.
  - `Assistant.test.tsx` (2 tests): chat message submission & rule-based fallback banner.
  - `Accessibility.test.tsx` (3 tests): `axe-core` audit on LandingPage, ProfilePage, and AboutPage (0 critical/serious violations).
  - `PagesAndI18n.test.tsx` (4 tests): Daily Routine timeline, Indoor tabs, Community checklist, Profile persistence & Hindi UI switch.

### 4. Frontend TypeScript, Lint, Security & Production Build
- `npm run typecheck` (`tsc -b --noEmit`): **0 errors**.
- `npm run lint` (`oxlint`): **0 errors** (8 warnings).
- `npm audit --audit-level=high`: **0 vulnerabilities**.
- `npm run build` (`vite build`): **Succeeded in 1.03s** (code-split chunks with Leaflet `maps` chunk separated).

### 5. Live End-to-End & Visual QA (Playwright + Chrome)
- **Command:** `python tests/e2e_visual_qa.py` against live `uvicorn` (`:8080`) + `vite preview` (`:5173`)
- **Result:** **9/9 E2E checks passed**, **`CONSOLE_ERRORS_COUNT: 0`**, zero horizontal overflow on desktop (`1440x900`) and mobile (`390x844`).
- Verified live Open-Meteo Air Quality readings, 24h forecast & history, Open-Meteo Geocoding search, Leaflet + OpenStreetMap rendering, live `gemini-3.1-flash-lite` chat/routine/indoor/impact responses, and deterministic CO2e math.
