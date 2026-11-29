# AirWise AI — Hackathon Submission Fields

### Challenges
[Challenge 6] Urban Air Quality Assistant

### Public GitHub Repository Link
https://github.com/Koushik1914/airwise-ai

### Project Deployed Link
https://airwise-ai-lemon.vercel.app

### Describe the changes/updates made in the deployed version
Upgraded and hardened AirWise AI in production on Vercel (React 19 + TypeScript strict + Vite frontend and FastAPI Python backend): refactored backend services with centralized domain constants, custom exceptions, shared HTTPX connection pooling across FastAPI lifespan, table-driven AQI classifications, and extracted helper functions (reducing Radon max cyclomatic complexity from C-12 to A/B avg 2.61, 0 MyPy/Ruff/Bandit/Vulture issues). Upgraded dependencies (fastapi 0.165.0, starlette 1.10.0, python-dotenv 1.2.4, pytest 9.2.0) to clear all 18 pip-audit CVEs, enforced 64 KB request limits (HTTP 413), and added Content-Security-Policy, HSTS, X-Content-Type-Options, and X-Frame-Options headers on all HTML and API routes. Fixed AbortSignal cancellation, removed dead assets, eliminated all oxlint warnings, and added Escape mobile drawer handling. Expanded automated suites to 50 Pytest tests (94% total coverage), 21 Vitest tests (axe-core light/dark), and 9 live E2E journeys (0 console errors).

*(Character count: 1004 / 1024)*

### Mention the Gen AI services utilized in the submission, and where did you utilize it?
Runtime Generative AI uses the Google Gemini API exclusively via the official `google-genai` Python SDK (`google.genai.Client`) and configurable `gemini-3.1-flash-lite` model (`GEMINI_MODEL`), deployed securely with server-side `GEMINI_API_KEY` on Vercel. Gemini powers: (1) Context-grounded conversational Q&A (`/api/assistant/chat`) combining live Open-Meteo AQI and household profiles; (2) Structured JSON Daily Routine generation (`/api/routine/generate`); (3) Categorized Indoor Air Quality recommendations (`/api/indoor/recommendations`); (4) Community action planning (`/api/community/recommendations`); (5) Plain-language explanations of deterministic CO2e savings (`/api/impact/calculate`); and (6) Multilingual generation across English, Hindi, Telugu, and Tamil. All numerical emission factors are computed deterministically in Python, with Pydantic schema validation and rule-based fallbacks. Separately, Google Antigravity assisted software development and testing.

*(Character count: 978 / 1024)*

### LinkedIn Post
See [LINKEDIN_POST.md](LINKEDIN_POST.md).
