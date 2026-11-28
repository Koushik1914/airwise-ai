# AirWise AI — Testing Report & Verification

## Executed Test Suites

### 1. Backend Unit & Integration Tests (`pytest`)
- **Command:** `pytest --cov=app --cov-report=term-missing`
- **Result:** **26 passed** (0 failed) across 4 test modules:
  - `backend/tests/test_calculations.py` (6 tests): emission factors, zero-emission active modes, carpooling occupancy division, Petrol Car → Metro savings, invalid mode error, boundary distances.
  - `backend/tests/test_air_quality.py` (5 tests): mocked Google Air Quality API current conditions (CPCB preference + TTL cache), HTTP 403 error handling, forecast parsing, history graceful degradation, Geocoding parsing.
  - `backend/tests/test_api.py` (8 tests): `/health` + security headers, invalid coordinate rejection (422), mocked current/history/location endpoints, prompt-injection rejection (400), impact calculation endpoint, routine & indoor endpoints.
  - `backend/tests/test_gemini_and_security.py` (7 tests): mocked `google-genai` SDK success paths (chat, routine, indoor, community, impact explanation), fallback behavior, JSON fence parsing, reverse geocoding, cache ops, SSRF & sanitization checks.
- **Measured Coverage:** **84% total** (1,014 statements, 158 missed; 100% on `emission_calculator.py`, `schemas/*`, `prompts/system_prompts.py`, `api/health.py`).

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
- **Measured Coverage:** **65.29% statements / 68.13% lines** across source files.

### 4. Frontend TypeScript, Lint, Security & Production Build
- `npm run typecheck` (`tsc -b --noEmit`): **0 errors**.
- `npm run lint` (`oxlint`): **0 errors** (9 non-blocking warnings).
- `npm audit --audit-level=high`: **0 vulnerabilities**.
- `npm run build` (`vite build`): **Succeeded in 1.96s** (code-split chunks).

### 5. Live Gemini Smoke Test & Playwright E2E
- Live `google-genai` SDK verification with `gemini-3.1-flash-lite` succeeded for chat, indoor recommendations (6 structured items), and impact explanation.
- Playwright E2E (`backend/tests/e2e_visual_qa.py`) against `vite preview` + `uvicorn` passed all 9 checks across desktop (`1440x900`) and mobile (`390x844`) with zero horizontal overflow.
- **Note:** Live Google Air Quality API, Geocoding API, and Maps JS API returned `403`/`503`/`BillingNotEnabledMapError` because no active billing account is currently attached to the GCP project.
