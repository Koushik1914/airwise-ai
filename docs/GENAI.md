# AirWise AI — Generative AI Architecture

## Runtime GenAI vs Development Assistance

- **Runtime Generative AI:** AirWise AI calls the **Google Gemini API** at runtime using the official **`google-genai`** Python SDK (`google.genai.Client`) and configurable **`gemini-3.1-flash-lite`** model (`GEMINI_MODEL` environment variable).
- **Development Assistance:** Google Antigravity was used as the engineering assistant during codebase implementation, testing, and documentation—separate from the application's live runtime Gemini pipeline.

## Grounding & Guardrails

1. **Strict Grounding:** Environmental context (`overall_aqi`, `overall_category`, `dominant_pollutant`, pollutant concentrations, and hourly forecasts) is injected server-side from validated Google Air Quality API responses.
2. **No Fabricated Numbers:** Deterministic CO2e emission savings are calculated in `backend/app/services/emission_calculator.py`; Gemini only explains the computed results.
3. **Medical & Safety Guardrails:** System prompts (`backend/app/prompts/system_prompts.py`) prohibit medical diagnoses, forbid claiming outdoor conditions are "safe" (requiring "relatively lower-pollution" phrasing), and explicitly ban ozone-generating air cleaners.
4. **Prompt Injection Resistance:** `sanitize_user_message()` strips HTML tags, enforces a 2,000-character limit, and rejects known instruction-override patterns with HTTP 400.
5. **Bounded Context & Timeouts:** System context is capped at 8,000 characters, output tokens at 2,048 (chat/impact) and 4,096 (structured JSON), and HTTP timeout at 30 seconds.
6. **Structured Output Validation & Fallbacks:** Routine, indoor, and community generators request JSON (`response_mime_type="application/json"`), validate every item against Pydantic schemas, and degrade gracefully to labeled rule-based fallbacks (`is_fallback=True`) if Gemini is unavailable.
7. **Multilingual Generation:** Supports English (`en`), Hindi (`hi`), Telugu (`te`), and Tamil (`ta`).
