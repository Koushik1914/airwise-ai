# AirWise AI — Hackathon Submission Fields

### Challenges
[Challenge 6] Urban Air Quality Assistant

### Public GitHub Repository Link
https://github.com/Koushik1914/airwise-ai

### Project Deployed Link
https://airwise-ai-lemon.vercel.app

### Describe the changes/updates made in the deployed version
Built and deployed AirWise AI publicly on Vercel (React 19 + TypeScript strict + Vite frontend and Python FastAPI serverless backend). Implemented 10 accessible pages: Landing, Real-Time AQI Dashboard (Open-Meteo Air Quality & Geocoding APIs with US AQI & European AQI standards clearly separated, PM2.5/PM10/NO2/O3/CO/SO2 cards, 24h forecast & history charts, and modeled-estimate disclosure), Gemini AI Assistant, Daily Routine Planner, 3-tier Indoor Air Quality Advisor, Deterministic CO2e Transport Impact Calculator (DEFRA 2024/UITP 2023 + Recharts), Interactive Leaflet/OpenStreetMap Viewer, Community Action Center, Family Profile (localStorage), and Methodology. Hardened security with server-side GEMINI_API_KEY isolation, SlowAPI rate limiting, prompt-injection rejection, SSRF checks, and HTTP security headers; verified with 26 Pytest tests (86% coverage), 12 Vitest tests (axe-core WCAG 2.2 AA), and 9 live Playwright E2E checks (0 console errors).

*(Character count: 961 / 1024)*

### Mention the Gen AI services utilized in the submission, and where did you utilize it?
Runtime Generative AI uses the Google Gemini API exclusively via the official `google-genai` Python SDK (`google.genai.Client`) and configurable `gemini-3.1-flash-lite` model (`GEMINI_MODEL`), deployed securely with server-side `GEMINI_API_KEY` on Vercel. Gemini powers: (1) Context-grounded conversational Q&A (`/api/assistant/chat`) combining live Open-Meteo AQI and household profiles; (2) Structured JSON Daily Routine generation (`/api/routine/generate`); (3) Categorized Indoor Air Quality recommendations (`/api/indoor/recommendations`); (4) Community action planning (`/api/community/recommendations`); (5) Plain-language explanations of deterministic CO2e savings (`/api/impact/calculate`); and (6) Multilingual generation across English, Hindi, Telugu, and Tamil. All numerical emission factors are computed deterministically in Python, with Pydantic schema validation and rule-based fallbacks. Separately, Google Antigravity assisted software development and testing.

*(Character count: 978 / 1024)*

### LinkedIn Post
See [LINKEDIN_POST.md](LINKEDIN_POST.md).
