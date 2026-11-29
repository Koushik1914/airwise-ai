# AirWise AI — Hackathon Submission Fields

### Challenges
[Challenge 6] Urban Air Quality Assistant

### Public GitHub Repository Link
https://github.com/Koushik1914/airwise-ai

### Project Deployed Link
https://airwise-ai-lemon.vercel.app

### Describe the changes/updates made in the deployed version
Completed Phase 2 & root-cause architectural hardening of AirWise AI on Vercel (React 19 + TypeScript strict + Vite frontend, FastAPI backend). Backend fixes: replaced ineffective SlowAPIMiddleware route matching with active per-IP per-route rate limiting (HTTP 429), moved API request/response schemas into Pydantic modules (`HealthResponse`, `LocationResult`, typed `IndoorRecommendation.is_fallback`), unified Gemini upstream HTTP 503 handling, eliminated `# type: ignore` via TypedDict emission factors, removed legacy `_api_key` args, added per-item Gemini JSON validation, upgraded FastAPI/Starlette/dotenv/pytest (0 pip-audit CVEs), and enforced 64 KB limits (HTTP 413) + CSP/HSTS headers. Frontend fixes: extracted shared `AQI_LEVELS` scale, decomposed Profile/Dashboard/Calculator pages, aligned daily commute units, added unmount guards, and removed dead UI/Firebase/Render files + unused Radix packages; verified via 52 Pytest (94% cov), 22 Vitest (axe-core), and 9 live E2E checks.

*(Character count: 1004 / 1024)*

### Mention the Gen AI services utilized in the submission, and where did you utilize it?
Runtime Generative AI uses the Google Gemini API exclusively via the official `google-genai` Python SDK (`google.genai.Client`) and configurable `gemini-3.1-flash-lite` model (`GEMINI_MODEL`), deployed securely with server-side `GEMINI_API_KEY` on Vercel. Gemini powers: (1) Context-grounded conversational Q&A (`/api/assistant/chat`) combining live Open-Meteo AQI and household profiles; (2) Structured JSON Daily Routine generation (`/api/routine/generate`); (3) Categorized Indoor Air Quality recommendations (`/api/indoor/recommendations`); (4) Community action planning (`/api/community/recommendations`); (5) Plain-language explanations of deterministic CO2e savings (`/api/impact/calculate`); and (6) Multilingual generation across English, Hindi, Telugu, and Tamil. All numerical emission factors are computed deterministically in Python, with per-item Pydantic validation and rule-based fallbacks. Separately, Google Antigravity assisted software development and testing.

*(Character count: 980 / 1024)*

### LinkedIn Post
See [LINKEDIN_POST.md](LINKEDIN_POST.md).
