# AirWise AI

**Breathe Smarter. Live Cleaner.**

An intelligent, production-ready urban air quality assistant built for **Challenge 6: Urban Air Quality Assistant**. AirWise AI helps families and communities navigate severe winter smog and urban air pollution using Google environmental services, deterministic carbon impact modeling, and personalized Google Gemini recommendations.

## Problem Statement

Urban households—especially families with children, elderly members, and respiratory sensitivities—need clear, trustworthy, localized guidance on *when* to ventilate or step outside, *how* to reduce indoor pollution affordably, and *what* impact cleaner commuting choices have on emissions.

## Implemented Features

- **Real-Time Air Quality Dashboard:** Current AQI, pollutant breakdown (`PM2.5`, `PM10`, `NO2`, `O3`, `CO`, `SO2`), Indian CPCB (`ind_cpcb`) vs. Universal AQI (`uaqi`) clarity, modeled-estimate disclosure, 24-hour hourly forecast, and historical trend tab.
- **Gemini AI Assistant:** Conversational advisor grounded in local AQI and household profile with prompt-injection resistance, safety guardrails, and rule-based fallbacks.
- **AI Daily Routine Planner:** Interactive timeline highlighting relatively lower-pollution windows and low-exposure indoor alternatives.
- **Indoor Air Quality Advisor:** Categorized into **No-Cost**, **Low-Cost**, and **Equipment** tiers (explicitly excluding harmful ozone generators).
- **Deterministic CO2e Impact Calculator:** Compares 10 commute modes using UK DEFRA 2024, UITP 2023, and USDA benchmarks with Recharts charts and Gemini explanations.
- **Google Maps Air Quality Visualization:** Interactive map with Air Quality heatmap tile toggle, AQI legend, and accessible text alternative.
- **Community Action Center:** Gemini-generated collective initiatives paired with a browser-persisted checklist.
- **Family & Lifestyle Profile:** Privacy-first local browser storage with edit and delete controls.
- **Multilingual UI & AI:** Supports **English**, **Hindi**, **Telugu**, and **Tamil**.

## Application Screenshots

| Landing Page | Gemini AI Assistant |
|---|---|
| ![Landing](docs/screenshots/01-landing.jpg) | ![Assistant](docs/screenshots/03-assistant.jpg) |

| Indoor Air Quality Advisor | CO2e Impact Calculator |
|---|---|
| ![Indoor](docs/screenshots/05-indoor.jpg) | ![Calculator](docs/screenshots/06-calculator.jpg) |

## System Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript (Firebase Hosting)"] --> API["FastAPI REST API (Cloud Run)"]
    API --> Sec["Sanitization, CORS & SlowAPI Rate Limiter"]
    Sec --> Cache["TTLCache (5m AQ / 1h Geo)"]
    Cache --> GoogleMaps["Google Air Quality & Geocoding APIs"]
    GoogleMaps --> Calc["Deterministic CO2e Engine (DEFRA/UITP)"]
    Calc --> Gemini["Google Gemini (google-genai SDK: gemini-3.1-flash-lite)"]
    Gemini --> UI
```

## Technology Stack

- **Frontend:** React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, Radix UI, Lucide Icons, Recharts, Google Maps JS API
- **Backend:** Python 3.11, FastAPI, Pydantic v2, HTTPX, Uvicorn, SlowAPI, Cachetools
- **Generative AI:** Google Gemini API (`google-genai` SDK, `gemini-3.1-flash-lite`)
- **Testing & Quality:** Pytest + pytest-cov, Ruff, Vitest + React Testing Library, `axe-core`, Playwright, `oxlint`

## Local Setup

### Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate  # or source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env    # add GEMINI_API_KEY and GOOGLE_MAPS_API_KEY
uvicorn app.main:app --reload --port 8080
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local  # add VITE_MAPS_API_KEY
npm run dev
```

## Measured Test Results

- **Backend (`pytest --cov=app`):** 26 passed, 0 failed, **84% coverage**; `ruff check`: **0 errors**
- **Frontend (`vitest run --coverage`):** 5 files passed, 12 tests passed (including `axe-core` WCAG checks); `tsc -b --noEmit`: **0 errors**; `oxlint`: **0 errors**
- **Security:** `npm audit --audit-level=high`: **0 vulnerabilities**; secret scan: **0 hits**
- **E2E (`e2e_visual_qa.py`):** 9/9 Playwright checks passed across desktop (`1440x900`) and mobile (`390x844`)

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [REST API](docs/API.md)
- [GenAI Design](docs/GENAI.md)
- [Security](docs/SECURITY.md)
- [Testing Report](docs/TESTING.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Emission Methodology](docs/EMISSION_METHODOLOGY.md)
- [Google Cloud Setup](docs/GOOGLE_CLOUD_SETUP.md)
- [Cost Estimation](docs/COST_ESTIMATION.md)
- [Evaluation Alignment](docs/EVALUATION_ALIGNMENT.md)
- [Submission Deliverables](docs/SUBMISSION.md)

## Known Limitations

- Google Air Quality API, Geocoding API, and Maps JS API require an active Google Cloud Billing Account linked to the project.
- Outdoor gridded AQI values are modeled estimates, not physical monitoring station readings, and do not measure indoor air quality.
- Individual commute CO2e savings do not translate directly into an equivalent immediate drop in citywide AQI.

## Repository & Deployment Status

- **Public GitHub Repository:** https://github.com/Koushik1914/airwise-ai
- **Google Gemini (`gemini-3.1-flash-lite`):** Verified live at runtime via `google-genai` SDK.
- **Google Air Quality API / Google Maps / Google Geocoding / Cloud Run / Firebase Hosting:** Implemented and configured; available after linking an active Google Cloud Billing Account and running `firebase login` (currently left blocked per configuration).

## License

[MIT](LICENSE)
