# AirWise AI

**Breathe Smarter. Live Cleaner.**

An intelligent, production-ready urban air quality assistant built for **Challenge 6: Urban Air Quality Assistant**. AirWise AI helps families and communities navigate severe winter smog and urban air pollution using live environmental data, deterministic carbon impact modeling, and personalized **Google Gemini** recommendations.

## Chosen Vertical

**[Challenge 6] Urban Air Quality Assistant** — A practical, context-aware GenAI assistant helping urban families (especially children, elderly members, and households with respiratory sensitivities) navigate severe winter smog and urban air pollution.

## Problem Statement

Urban households need clear, trustworthy, localized guidance on *when* to ventilate or step outside, *how* to reduce indoor pollution affordably, and *what* impact cleaner commuting choices have on emissions—rather than raw, unexplained AQI numbers.

## Approach and Logic

AirWise AI uses a **hybrid deterministic + Generative AI architecture** to combine real environmental data with transparent decision making:
1. **Live Environmental Grounding:** Location coordinates resolve via Open-Meteo Geocoding and fetch live pollutants (`PM2.5`, `PM10`, `NO2`, `O3`, `CO`, `SO2`), `US AQI (EPA)`, `European AQI`, 24h history, and 24h hourly forecasts from Open-Meteo (with TTL caching).
2. **Household Context Filtering:** User preferences (household size, children, elderly, respiratory sensitivity, commute mode/distance, indoor cooking frequency, budget tier, and language) are stored locally in `localStorage` and injected into server-side system prompts.
3. **Deterministic Math Before AI:** All CO2e emission comparisons and tree equivalents are computed deterministically in Python (`backend/app/services/emission_calculator.py`) using UK DEFRA 2024, UITP 2023, IPCC AR6, and USDA factors—Google Gemini never invents numbers or readings.
4. **Safety & Guardrails:** Prompts prevent medical diagnoses, prohibit claiming outdoor air is "safe" (using "relatively lower-pollution windows" instead), exclude harmful ozone air cleaners, validate structured JSON against Pydantic schemas, and fall back gracefully to rule-based guidance if Gemini is unavailable.

## How the Solution Works

1. **Select Location & Profile:** Search any city or use browser geolocation, and optionally configure your family & commute profile (`Profile` page).
2. **Inspect Live Air Quality:** View current AQI severity, dominant pollutant, pollutant cards, 24h forecast & historical trend charts (`Dashboard`), and interactive spatial context (`Air Quality Map`).
3. **Get Personalized AI Guidance:** Ask questions in `English`, `Hindi`, `Telugu`, or `Tamil` (`AI Assistant`), generate a time-slotted `Daily Routine`, explore `No-Cost / Low-Cost / Equipment` strategies (`Indoor Advisor`), calculate commute savings (`Impact Calculator`), and track local initiatives (`Community`).

## Assumptions Made

- **Modeled Outdoor Estimates:** Open-Meteo Copernicus CAMS outputs are gridded modeled estimates rather than physical roadside monitoring station sensors, and outdoor AQI does not directly measure indoor air quality.
- **Emission Benchmarks:** CO2e savings reflect operational fleet averages (vehicle-km scaled by occupancy for private modes; passenger-km for transit) rather than full manufacturing lifecycle emissions.
- **No Direct Local AQI Equivalence:** Individual commute CO2e reductions lower greenhouse gases and tailpipe pollution over time but do not equate directly to a proportional, immediate citywide AQI drop.
- **Privacy-First Local Storage:** Household preferences and community checklists stay in browser `localStorage` without server-side PII databases.
- **Informational Support Only:** Guidance is non-diagnostic; sensitive groups should consult healthcare professionals for medical decisions.

## Implemented Features

- **Real-Time Air Quality Dashboard:** Live **US AQI (EPA)** and **European AQI** metrics, pollutant breakdown (`PM2.5`, `PM10`, `NO2`, `O3`, `CO`, `SO2`), modeled-estimate disclosure, 24-hour hourly forecast, and 24-hour historical trends via **Open-Meteo Air Quality API**.
- **City Search & Geolocation:** Fast city/neighbourhood lookup powered by **Open-Meteo Geocoding API** plus optional browser geolocation.
- **Gemini AI Assistant:** Conversational advisor grounded in live local AQI and household profiles using **Google Gemini (`gemini-3.1-flash-lite`)** via `google-genai` SDK, with prompt-injection resistance, safety guardrails, and rule-based fallbacks.
- **AI Daily Routine Planner:** Interactive timeline highlighting relatively lower-pollution windows and low-exposure indoor alternatives.
- **Indoor Air Quality Advisor:** Categorized into **No-Cost**, **Low-Cost**, and **Equipment** tiers (explicitly excluding harmful ozone generators).
- **Deterministic CO2e Impact Calculator:** Compares 10 commute modes using UK DEFRA 2024, UITP 2023, and USDA benchmarks with Recharts charts and Gemini explanations.
- **Interactive Air Quality Map:** **Leaflet + OpenStreetMap** map with AQI markers, dispersion radius overlay, US EPA legend, and accessible text summary.
- **Community Action Center:** Gemini-generated collective initiatives paired with a browser-persisted checklist.
- **Family & Lifestyle Profile:** Privacy-first local browser storage with edit and delete controls.
- **Multilingual UI & AI:** Supports **English**, **Hindi**, **Telugu**, and **Tamil**.

## Application Screenshots

| Landing Page | Real-Time AQI Dashboard |
|---|---|
| ![Landing](docs/screenshots/01-landing.jpg) | ![Dashboard](docs/screenshots/02-dashboard.jpg) |

| Gemini AI Assistant | AI Daily Routine Planner |
|---|---|
| ![Assistant](docs/screenshots/03-assistant.jpg) | ![Routine](docs/screenshots/04-routine.jpg) |

| Indoor Air Quality Advisor | Interactive Air Quality Map |
|---|---|
| ![Indoor](docs/screenshots/05-indoor.jpg) | ![Map](docs/screenshots/07-map.jpg) |

## System Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript + Leaflet/OSM"] --> API["FastAPI REST API"]
    API --> Sec["Sanitization, CORS & SlowAPI Rate Limiter"]
    Sec --> Cache["TTLCache (5m AQ / 1h Geo)"]
    Cache --> OpenMeteo["Open-Meteo Air Quality & Geocoding APIs"]
    OpenMeteo --> Calc["Deterministic CO2e Engine (DEFRA/UITP)"]
    Calc --> Gemini["Google Gemini (google-genai SDK: gemini-3.1-flash-lite)"]
    Gemini --> UI
```

## Technology Stack

- **Frontend:** React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, Radix UI, Lucide Icons, Recharts, Leaflet + OpenStreetMap
- **Backend:** Python 3.11, FastAPI, Pydantic v2, HTTPX, Uvicorn, SlowAPI, Cachetools
- **Generative AI (Exclusive Runtime LLM):** Google Gemini API (`google-genai` SDK, `gemini-3.1-flash-lite`)
- **Environmental & Mapping Data:** Open-Meteo Air Quality API (Copernicus CAMS), Open-Meteo Geocoding API, OpenStreetMap
- **Testing & Quality:** Pytest + pytest-cov, Ruff, Vitest + React Testing Library, `axe-core`, Playwright, `oxlint`

## Local Setup

### Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate  # or source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env    # add GEMINI_API_KEY
uvicorn app.main:app --reload --port 8080
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

## Measured Test Results

- **Backend (`pytest --cov=app --cov-branch`):** 52 passed, 0 failed, **94% combined coverage** (`95.8%` line / `88.1%` branch); `ruff`: **0 errors**; `mypy`: **0 errors** (39 files); `bandit`: **0 issues**; `vulture`: **0 dead symbols**; `radon` max CC **`B`**, average **`A`**; `pip-audit`: **0 known vulnerabilities**
- **Frontend (`vitest run --coverage`):** 8 files passed, 22 tests passed (including `axe-core` WCAG checks in light & dark mode, **`80.8%`** line coverage); `tsc -b --noEmit`: **0 errors**; `oxlint`: **0 errors, 0 warnings**; Prettier: **clean**
- **Security:** `npm audit --audit-level=moderate`: **0 vulnerabilities**; live security headers (`CSP`, `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), `400` injection rejection, `413` body-size limit, `429` rate limit, and `0`-secret scan verified
- **Playwright E2E (`e2e_visual_qa.py`):** 9/9 checks passed on live production across desktop (`1440x900`) and mobile (`390x844`), **0 console errors**

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [REST API](docs/API.md)
- [GenAI Design](docs/GENAI.md)
- [Code Quality Report](docs/CODE_QUALITY.md)
- [Security](docs/SECURITY.md)
- [Performance Report](docs/PERFORMANCE.md)
- [Testing Report](docs/TESTING.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Emission Methodology](docs/EMISSION_METHODOLOGY.md)
- [Evaluation Alignment](docs/EVALUATION_ALIGNMENT.md)
- [Submission Deliverables](docs/SUBMISSION.md)

## Repository & Deployment Status

- **Live Deployed Application:** https://airwise-ai-lemon.vercel.app
- **Public GitHub Repository:** https://github.com/Koushik1914/airwise-ai
- **Hosting:** Vercel Hobby Tier (React/Vite static CDN + Python FastAPI Serverless Functions)
- **Google Gemini (`gemini-3.1-flash-lite`):** Verified live at runtime via `google-genai` SDK with `GEMINI_API_KEY` stored securely in Vercel Environment Variables.

## Known Limitations

- Outdoor gridded AQI values (Open-Meteo CAMS) are modeled estimates, not physical monitoring station readings, and do not measure indoor air quality.
- Individual commute CO2e savings do not translate directly into an equivalent immediate drop in citywide AQI.

## License

[MIT](LICENSE)
