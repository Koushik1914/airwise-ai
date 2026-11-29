# AirWise AI — Phase 2 Testing Report & Verification

## 1. Executed Test Suites

### Backend Unit & Integration Tests (`pytest`)
- **Command:** `pytest --cov=app --cov-branch --cov-report=term-missing`
- **Result:** **52 passed** (`0` failed, up from `26 passed` baseline) across 4 test suites (with isolated fixture resetting caches and rate-limiter buckets in `conftest.py`):
  - `backend/tests/test_air_quality.py`: Open-Meteo current conditions, US/European AQI classification bands, bounded HTTP retry & transient recovery, 4xx non-retried errors, malformed JSON payload handling, forecast & history degradation, empty pollutant fallbacks, Open-Meteo Geocoding queries & invalid item filtering, and shared HTTP client lifecycle.
  - `backend/tests/test_api.py`: `/health` and security header enforcement, oversized request body rejection (`413` > `64 KB`), coordinate range rejection (`422`), mocked air quality (`503`/`500`) and geocoding errors (`503`), prompt-injection rejection (`400`), `context_service` graceful degradation, and Gemini error handling across chat, routine, indoor, community, and impact routes.
  - `backend/tests/test_calculations.py`: All `TransportMode` DEFRA/UITP emission factors, zero-emission modes, carpool occupancy scaling, parameterized commuter distances/days, zero/negative savings clamping, and invalid mode errors.
  - `backend/tests/test_gemini_and_security.py`: `google-genai` SDK structured JSON mocks, malformed JSON & quota exception fallbacks, prompt-injection & HTML sanitization, query sanitization, SSRF private-IP blocking, Pydantic `Settings` parsing, thread-safe `TTLCache` operations, and JSON log formatting (`RequestIdFilter`).
- **Measured Coverage:** **94% combined statement + branch** (`1,155` statements, `49` missed = `95.8%` line coverage; `168` branches, `20` partial = `88.1%` branch coverage). Critical modules: `emission_calculator.py` (`100%`), `context_service.py` (`100%`), `cache.py` (`100%`), `constants.py` (`100%`), `schemas/*` (`100%`), `api/air_quality.py`, `api/community.py`, `api/indoor.py`, `api/locations.py`, `api/routine.py`, `api/health.py` (`100%`), `security.py` (`98%`), `geocoding.py` (`98%`), `air_quality.py` (`93%`), `main.py` (`93%`).

### Backend Static Analysis, Types, Security & Complexity
- `ruff check app tests`: **0 errors** (All checks passed).
- `mypy app tests`: **0 errors** across 38 source files.
- `bandit -r app -ll -ii`: **0 issues** across 2,144 Python LOC.
- `vulture app --min-confidence 80`: **0 dead symbols**.
- `radon cc app -s -n C -a`: **0 C/D/E/F complexity blocks**, average **`A (2.61)`** across 123 blocks.
- `pip-audit -r requirements.txt`: **No known vulnerabilities found**.

### Frontend Unit, Integration & Accessibility Tests (`vitest` + `axe-core`)
- **Command:** `npx vitest run --coverage`
- **Result:** **8 test files passed, 22 tests passed** (`0` failed, up from `5 files, 12 tests` baseline):
  - `Dashboard.test.tsx` (2 tests): AQI rendering & retry flow after API error.
  - `ImpactCalculator.test.tsx` (2 tests): CO2e savings KPI cards, chart & Gemini summary, inline numeric validation (`aria-invalid`), and API alert handling.
  - `Assistant.test.tsx` (2 tests): Chat message submission & fallback banner.
  - `Accessibility.test.tsx` (2 suites): `axe-core` audit across `LandingPage`, `ProfilePage`, `AboutPage`, `ImpactCalculatorPage`, `RoutinePlannerPage`, and `Header` (light & dark mode — **0 critical/serious violations**).
  - `PagesAndI18n.test.tsx` (4 tests): Routine timeline, Indoor tabs, Community checklist, Profile persistence & Hindi UI switch.
  - `LocationSearch.test.tsx` (3 tests): Keyboard combobox navigation, debounced search & `Escape` dismissal, fallback resilience.
  - `ApiAndHooks.test.tsx` (4 tests): Typed `ApiError`, `AbortSignal` propagation, `selectPrimaryIndex`, and `useAirQuality` cache/refetch.
  - `MapAndHeader.test.tsx` (2 tests): Theme toggle, header dropdown + `Escape`, Leaflet map accessible region & overlay toggle.
- **Measured Coverage:** **77.73% statements / 80.79% lines / 66.87% branches** (`AQI_LEVELS` `100%`, `DashboardCurrentCard` `100%`, `ImpactResultsPanel` `100%`, `LocationSearch.tsx` `92.1%`, `errors.ts` `100%`, `constants.ts` `90%`, `AppContext.tsx` `88.4%`, `RoutinePlannerPage` `93.33%`, `CommunityPage` `92%`, `IndoorAdvisorPage` `92%`, `AssistantPage` `89.47%`, `useAirQuality` `85%`, `api.ts` `83.33%`).

### Frontend Typecheck, Lint, Format, Audit & Production Build
- `npm run format:check`: **All matched files use Prettier code style!**
- `npm run typecheck`: **0 errors**.
- `npm run lint` (`oxlint`): **0 errors, 0 warnings** (61 files, 116 rules).
- `npm audit --audit-level=moderate`: **0 vulnerabilities**.
- `npm run build`: **Succeeded in ~1.1s**, `dist/` total `1,173.5 KB`.

### Live Production End-to-End Verification (`https://airwise-ai-lemon.vercel.app`)
- **Command:** `E2E_BASE_URL=https://airwise-ai-lemon.vercel.app python tests/e2e_visual_qa.py`
- **Result:** **9/9 E2E checks passed**, **`CONSOLE_ERRORS_COUNT: 0`**, verified live Open-Meteo AQI & Geocoding, live `gemini-3.1-flash-lite` assistant/routine/indoor/impact flows, Leaflet map rendering, mobile (`390x844`) layout & `Escape` drawer dismissal, plus HTTP header verification (`CSP`, `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), prompt injection `400`, and oversized body `413`.
