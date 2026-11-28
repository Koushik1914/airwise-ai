# AirWise AI — System Architecture

## Overview

AirWise AI is a full-stack urban air quality intelligence platform built with a **React 19 + TypeScript** frontend and a **Python + FastAPI** backend. **Google Gemini (`gemini-3.1-flash-lite`)** serves as the exclusive runtime generative AI service, paired with **Open-Meteo Air Quality & Geocoding APIs** and **Leaflet + OpenStreetMap** for billing-free environmental intelligence and mapping.

## End-to-End GenAI Data Pipeline

```mermaid
flowchart LR
    User["User Request & Local Profile"] --> API["FastAPI REST API"]
    API --> Security["Input Sanitization & Rate Limiting"]
    Security --> Cache{"TTL Cache Hit?"}
    Cache -- Yes --> Normalize["Normalized Environmental Context"]
    Cache -- No --> OpenMeteo["Open-Meteo Air Quality & Geocoding APIs"]
    OpenMeteo --> Normalize
    Normalize --> Impact["Deterministic CO2e Calculator (DEFRA/UITP)"]
    Impact --> Rules["Validated Safety & Health Constraints"]
    Rules --> Gemini["Google Gemini (google-genai SDK)"]
    Gemini --> SchemaVal["Pydantic Schema Validation"]
    SchemaVal -- Valid --> Response["Structured JSON / Multilingual UI"]
    SchemaVal -- Error/Unavailable --> Fallback["Rule-Based Fallback Response"]
```

## Module Architecture

| Layer | Responsibility | Key Files |
|---|---|---|
| Frontend UI | Responsive SPA, WCAG 2.2 AA components, Recharts, Leaflet + OpenStreetMap | `frontend/src/pages/*`, `frontend/src/components/*` |
| Client State | LocalStorage persistence for family profile, location, theme, checklist | `frontend/src/contexts/AppContext.tsx` |
| API Gateway | FastAPI routers, CORS, security headers, SlowAPI rate limits | `backend/app/main.py`, `backend/app/api/*` |
| Environmental Services | Open-Meteo Air Quality (current, forecast, 24h history) & Geocoding | `backend/app/services/air_quality.py`, `geocoding.py` |
| Deterministic Engine | Transport operational CO2e savings & tree equivalents | `backend/app/services/emission_calculator.py` |
| GenAI Orchestration | Prompt separation, structured JSON parsing, rule-based fallbacks | `backend/app/services/gemini_service.py`, `prompts/system_prompts.py` |
| Security & Caching | Prompt-injection filtering, coordinate bounds, thread-safe TTLCache | `backend/app/core/security.py`, `cache.py` |
