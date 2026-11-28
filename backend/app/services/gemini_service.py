"""Gemini AI service using the google-genai SDK."""

from __future__ import annotations

import json
import logging
from datetime import UTC, datetime
from typing import Any

from google import genai
from google.genai import types

from app.core.config import settings
from app.core.security import sanitize_system_context, sanitize_user_message
from app.prompts.system_prompts import (
    AIR_QUALITY_ASSISTANT_SYSTEM,
    COMMUNITY_ADVISOR_SYSTEM,
    IMPACT_EXPLAINER_SYSTEM,
    INDOOR_ADVISOR_SYSTEM,
    ROUTINE_GENERATION_SYSTEM,
)
from app.schemas.impact import ImpactCalculationResult
from app.schemas.recommendations import (
    ChatRequest,
    ChatResponse,
    DailyRoutine,
    DailyRoutineActivity,
    IndoorRecommendation,
    Priority,
    Recommendation,
    RecommendationCategory,
)
from app.schemas.user import UserProfile

logger = logging.getLogger(__name__)

_client: genai.Client | None = None
_MODEL = settings.GEMINI_MODEL

LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil",
}


def _get_client() -> genai.Client | None:
    """Lazily initialise the Gemini client when an API key is configured."""
    global _client
    if not settings.gemini_configured:
        return None
    if _client is None:
        _client = genai.Client(api_key=settings.GEMINI_API_KEY)
    return _client


def _build_air_quality_context(air_quality: dict[str, Any] | None) -> str:
    if not air_quality:
        return "No current air quality data available."
    try:
        overall_aqi = air_quality.get("overall_aqi", "N/A")
        overall_category = air_quality.get("overall_category", "Unknown")
        dominant = air_quality.get("dominant_pollutant", "Unknown")
        location = air_quality.get("location_name", "Unknown location")
        dt = air_quality.get("date_time", "Unknown time")
        pollutants = air_quality.get("pollutants", [])
        pollutant_summary = ", ".join(
            f"{p.get('display_name', p.get('code'))}: {p.get('concentration')} {p.get('unit', '')}"
            for p in pollutants[:6]
            if p.get("concentration") is not None
        )
        ctx = (
            f"Location: {sanitize_system_context(str(location))}\n"
            f"Time: {sanitize_system_context(str(dt))}\n"
            f"Overall AQI: {overall_aqi} ({overall_category})\n"
            f"Dominant Pollutant: {dominant}\n"
            f"Pollutants: {pollutant_summary or 'Not detailed'}\n"
            "(Note: This is a modeled estimate, not a monitoring station measurement)"
        )
        return ctx[: settings.MAX_CHAT_CONTEXT_CHARS // 2]
    except Exception:
        return "Air quality data could not be parsed."


def _build_profile_context(profile: UserProfile | None) -> str:
    if not profile:
        return "No user profile provided."
    parts = [
        f"City: {sanitize_system_context(profile.city)}",
        f"Household size: {profile.household_size}",
        f"Has children: {profile.has_children}",
        f"Has elderly members: {profile.has_elderly}",
        f"Respiratory sensitivity: {profile.respiratory_sensitivity}",
        f"Transport mode: {profile.transport_mode.value}",
        f"Outdoor exercise: {profile.outdoor_exercise}",
        f"Indoor cooking intensity: {profile.indoor_cooking}",
        f"Has air purifier: {profile.has_air_purifier}",
        f"Budget preference: {profile.budget_preference.value}",
    ]
    if profile.work_start_hour is not None and profile.work_end_hour is not None:
        parts.append(f"Work hours: {profile.work_start_hour}:00 - {profile.work_end_hour}:00")
    if profile.commute_distance_km is not None:
        parts.append(f"Commute distance: {profile.commute_distance_km} km")
    return "\n".join(parts)[: settings.MAX_CHAT_CONTEXT_CHARS // 2]


def _fallback_chat_response(request: ChatRequest) -> ChatResponse:
    aqi = (request.air_quality or {}).get("overall_aqi")
    aqi_note = f"The reported AQI is {aqi}. " if aqi is not None else ""
    return ChatResponse(
        response=(
            f"[Rule-Based Fallback] {aqi_note}"
            "When outdoor AQI is elevated or unknown, limit strenuous outdoor exercise—especially for children, "
            "elderly family members, and anyone with respiratory sensitivities. Prefer early-afternoon or "
            "lower-traffic windows for brief ventilation, run kitchen exhaust fans while cooking, and consider "
            "metro, bus, carpooling, or cycling (when air quality permits) instead of solo petrol/diesel rides. "
            "Consult a qualified healthcare professional for medical advice."
        ),
        recommendations=[],
        is_fallback=True,
    )


def _fallback_routine(location: str) -> DailyRoutine:
    return DailyRoutine(
        date=datetime.now(tz=UTC).strftime("%Y-%m-%d"),
        location=location,
        activities=[
            DailyRoutineActivity(
                time_slot="6:30–8:00 AM",
                activity="Indoor stretching / light mobility instead of heavy outdoor running during smog",
                pollution_context="Winter mornings often trap pollutants near ground level (inversion).",
                reason="Avoid peak morning PM2.5 buildup while staying active.",
                alternative="Brisk indoor yoga or stair walking with windows closed.",
                expected_benefit="Reduces particulate inhalation during morning temperature inversions.",
            ),
            DailyRoutineActivity(
                time_slot="1:00–3:30 PM",
                activity="Brief cross-ventilation & essential outdoor errands",
                pollution_context="Afternoon mixing typically lowers surface concentration compared to rush hours.",
                reason="Solar heating disperses trapped smog more than early morning or late evening.",
                alternative="Keep errands short and wear a well-fitted N95/KN95 mask if AQI is high.",
                expected_benefit="Uses a relatively lower-pollution period without guaranteeing safe air.",
            ),
            DailyRoutineActivity(
                time_slot="5:30–9:00 PM",
                activity="Low-emission commute (Metro/Carpool) & indoor family evening",
                pollution_context="Evening rush-hour traffic increases NO2 and PM2.5 along roads.",
                reason="Keep windows shut, run exhaust fan during dinner cooking, and wet-mop dust.",
                alternative="Use HEPA air purifier in sleeping area if available.",
                expected_benefit="Limits overnight exposure for children and elderly family members.",
            ),
        ],
        overall_advice=(
            "Forecast-based Gemini schedule could not be generated right now; showing rule-based guidance. "
            "Always check live AQI before outdoor exercise."
        ),
        best_outdoor_window="Mid-afternoon (approx. 1:00–3:30 PM, verify live AQI first)",
        worst_outdoor_period="Early morning inversion & evening rush hour (6–9 AM, 6–9 PM)",
        is_fallback=True,
    )


def _safe_json_parse(text: str) -> Any | None:
    """Extract and parse JSON from model output."""
    text = text.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        lines = lines[1:] if lines[0].startswith("```") else lines
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        for start_char, end_char in [("{", "}"), ("[", "]")]:
            start = text.find(start_char)
            end = text.rfind(end_char)
            if start != -1 and end != -1 and end > start:
                try:
                    return json.loads(text[start : end + 1])
                except json.JSONDecodeError:
                    continue
        return None


async def generate_chat_response(request: ChatRequest) -> ChatResponse:
    """Generate a conversational response using Gemini."""
    client = _get_client()
    if client is None:
        return _fallback_chat_response(request)

    try:
        clean_message = sanitize_user_message(request.message)
        aq_context = _build_air_quality_context(request.air_quality)
        profile_context = _build_profile_context(request.user_profile)
        lang_name = LANGUAGE_NAMES.get(request.language, "English")

        system_instruction = (
            f"{AIR_QUALITY_ASSISTANT_SYSTEM}\n\n"
            f"=== CURRENT AIR QUALITY DATA ===\n{aq_context}\n\n"
            f"=== USER PROFILE ===\n{profile_context}\n\n"
            f"=== LANGUAGE ===\nRespond clearly in {lang_name}.\n"
            "Ensure your answer covers: recommended action, reason grounded in the local data above, "
            "expected benefit, practical steps, uncertainty/limitations, and safety considerations."
        )[: settings.MAX_CHAT_CONTEXT_CHARS]

        contents: list[types.Content] = []
        for msg in request.history[-10:]:
            role = "user" if msg.role == "user" else "model"
            contents.append(
                types.Content(
                    role=role,
                    parts=[types.Part(text=sanitize_user_message(msg.content))],
                )
            )
        contents.append(types.Content(role="user", parts=[types.Part(text=clean_message)]))

        response = await client.aio.models.generate_content(
            model=_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                max_output_tokens=2048,
                temperature=0.7,
                http_options=types.HttpOptions(timeout=30000),
            ),
        )

        text = response.text or ""
        if not text.strip():
            return _fallback_chat_response(request)
        return ChatResponse(response=text, recommendations=[], is_fallback=False)

    except Exception as exc:
        logger.error("Gemini chat error: %s", exc, exc_info=True)
        return _fallback_chat_response(request)


async def generate_daily_routine(
    profile: UserProfile,
    air_quality: dict[str, Any],
    forecast: dict[str, Any],
) -> DailyRoutine:
    """Generate a personalised daily routine based on forecast data."""
    location = sanitize_system_context(profile.city)
    client = _get_client()
    if client is None:
        return _fallback_routine(location)

    try:
        lang_name = LANGUAGE_NAMES.get(profile.language, "English")
        forecast_hours = forecast.get("forecast_hours", [])[:24]
        forecast_summary = json.dumps(
            {
                "location": air_quality.get("location_name", location),
                "current_aqi": air_quality.get("overall_aqi"),
                "current_category": air_quality.get("overall_category"),
                "forecast_available": len(forecast_hours) > 0,
                "forecast_hours": [
                    {
                        "time": h.get("date_time", ""),
                        "aqi": next(
                            (
                                idx.get("aqi")
                                for idx in h.get("indexes", [])
                                if idx.get("code") in {"ind_cpcb", "us_aqi", "uaqi", "european_aqi"}
                            ),
                            None,
                        ),
                    }
                    for h in forecast_hours
                ],
            },
            indent=2,
        )

        profile_ctx = _build_profile_context(profile)
        today = datetime.now(tz=UTC).strftime("%Y-%m-%d")

        prompt = (
            f"Generate a daily air quality routine for {today} in {location}. Respond in {lang_name}.\n\n"
            f"=== PROFILE ===\n{profile_ctx}\n\n"
            f"=== FORECAST DATA ===\n{forecast_summary}\n\n"
            "Return ONLY a JSON object matching this schema:\n"
            '{"date": "YYYY-MM-DD", "location": "string", '
            '"activities": [{"time_slot": "string", "activity": "string", '
            '"pollution_context": "string", "reason": "string", '
            '"alternative": "string or null", "expected_benefit": "string", '
            '"aqi_at_time": integer or null}], '
            '"overall_advice": "string", '
            '"best_outdoor_window": "string or null", '
            '"worst_outdoor_period": "string or null"}'
        )

        response = await client.aio.models.generate_content(
            model=_MODEL,
            contents=[types.Content(role="user", parts=[types.Part(text=prompt)])],
            config=types.GenerateContentConfig(
                system_instruction=ROUTINE_GENERATION_SYSTEM,
                max_output_tokens=4096,
                temperature=0.4,
                response_mime_type="application/json",
                http_options=types.HttpOptions(timeout=30000),
            ),
        )

        parsed = _safe_json_parse(response.text or "")
        if isinstance(parsed, dict):
            activities = [DailyRoutineActivity(**a) for a in parsed.get("activities", [])]
            return DailyRoutine(
                date=parsed.get("date", today),
                location=parsed.get("location", location),
                activities=activities,
                overall_advice=parsed.get("overall_advice", ""),
                best_outdoor_window=parsed.get("best_outdoor_window"),
                worst_outdoor_period=parsed.get("worst_outdoor_period"),
            )
    except Exception as exc:
        logger.error("Gemini routine generation error: %s", exc, exc_info=True)

    return _fallback_routine(location)


async def generate_indoor_recommendations(
    profile: UserProfile,
    air_quality: dict[str, Any],
) -> list[IndoorRecommendation]:
    """Generate indoor air quality improvement recommendations."""
    client = _get_client()
    if client is not None:
        try:
            aq_ctx = _build_air_quality_context(air_quality)
            profile_ctx = _build_profile_context(profile)
            lang_name = LANGUAGE_NAMES.get(profile.language, "English")

            prompt = (
                f"Respond in {lang_name}.\n\n"
                f"=== PROFILE ===\n{profile_ctx}\n\n"
                f"=== CURRENT AIR QUALITY ===\n{aq_ctx}\n\n"
                "Generate 6 indoor air quality recommendations covering no_cost, low_cost, and equipment tiers. "
                "Return ONLY a JSON array of objects with this schema:\n"
                '[{"category": "no_cost|low_cost|equipment", "title": "string", '
                '"description": "string", "implementation_steps": ["string"], '
                '"priority": "high|medium|low", "cost_estimate": "string or null"}]'
            )

            response = await client.aio.models.generate_content(
                model=_MODEL,
                contents=[types.Content(role="user", parts=[types.Part(text=prompt)])],
                config=types.GenerateContentConfig(
                    system_instruction=INDOOR_ADVISOR_SYSTEM,
                    max_output_tokens=4096,
                    temperature=0.4,
                    response_mime_type="application/json",
                    http_options=types.HttpOptions(timeout=30000),
                ),
            )

            parsed = _safe_json_parse(response.text or "")
            if isinstance(parsed, list) and len(parsed) > 0:
                return [IndoorRecommendation(**item) for item in parsed]

        except Exception as exc:
            logger.error("Gemini indoor recommendations error: %s", exc, exc_info=True)

    return [
        IndoorRecommendation(
            category="no_cost",
            title="Schedule ventilation around lower outdoor pollution windows",
            description=(
                "Keep windows sealed during morning/evening traffic peaks and ventilate "
                "briefly mid-afternoon when outdoor AQI dips."
            ),
            implementation_steps=[
                "Check live AQI on the Dashboard before opening windows.",
                "Seal gaps under exterior doors with rolled towels during severe smog.",
                "Cross-ventilate for 15–20 minutes only when outdoor pollution is relatively lower.",
            ],
            priority=Priority.HIGH,
            cost_estimate="Free",
        ),
        IndoorRecommendation(
            category="no_cost",
            title="Wet-mop floors and avoid indoor incense or smoking",
            description=(
                "Wet mopping traps settled PM2.5 dust instead of resuspending it like dry sweeping; "
                "eliminating smoke and incense cuts indoor particulate spikes."
            ),
            implementation_steps=[
                "Replace dry broom sweeping with damp mopping daily.",
                "Keep indoor areas strictly smoke-free and skip incense/candles on high-AQI days.",
            ],
            priority=Priority.HIGH,
            cost_estimate="Free",
        ),
        IndoorRecommendation(
            category="low_cost",
            title="Use kitchen exhaust ventilation while cooking",
            description=(
                "Cooking releases fine PM2.5 and NO2; running exhaust fans and covering pots " "reduces indoor buildup."
            ),
            implementation_steps=[
                "Turn on kitchen exhaust fan before igniting the stove.",
                "Cover boiling pots with lids and continue running exhaust 15 minutes after cooking.",
            ],
            priority=Priority.MEDIUM,
            cost_estimate="₹0 if fan exists; ₹1,500–₹3,000 for an exhaust fan",
        ),
        IndoorRecommendation(
            category="equipment",
            title="Operate a true-HEPA air purifier in bedrooms",
            description=(
                "True-HEPA filtration (without ozone/ionizer modes) reduces indoor fine particles "
                "in closed bedrooms for children and elderly members."
            ),
            implementation_steps=[
                "Place a suitably sized True-HEPA unit in the primary sleeping room with doors closed.",
                "Disable any ionizer/ozone setting if present and inspect pre-filters every 2–4 weeks.",
            ],
            priority=Priority.MEDIUM,
            cost_estimate="₹7,000–₹15,000",
        ),
    ]


async def generate_community_actions(
    profile: UserProfile,
    air_quality: dict[str, Any],
    community_type: str,
) -> list[Recommendation]:
    """Generate community-level air quality improvement recommendations."""
    client = _get_client()
    if client is not None:
        try:
            aq_ctx = _build_air_quality_context(air_quality)
            safe_community_type = sanitize_system_context(community_type)
            lang_name = LANGUAGE_NAMES.get(profile.language, "English")

            prompt = (
                f"Community type: {safe_community_type}\n"
                f"City: {sanitize_system_context(profile.city)}\n"
                f"Respond in {lang_name}.\n\n"
                f"=== CURRENT AIR QUALITY ===\n{aq_ctx}\n\n"
                "Generate 4 practical community air quality improvement recommendations. "
                "Return ONLY a JSON array matching this schema:\n"
                '[{"title": "string", "category": "outdoor_activity|indoor_air|'
                'transportation|health|community|routine", '
                '"priority": "high|medium|low", "recommendation": "string", '
                '"explanation": "string", '
                '"supporting_data": "string or null", "expected_benefit": "string", '
                '"action_steps": ["string"], "safety_notes": "string or null"}]'
            )

            response = await client.aio.models.generate_content(
                model=_MODEL,
                contents=[types.Content(role="user", parts=[types.Part(text=prompt)])],
                config=types.GenerateContentConfig(
                    system_instruction=COMMUNITY_ADVISOR_SYSTEM,
                    max_output_tokens=4096,
                    temperature=0.4,
                    response_mime_type="application/json",
                    http_options=types.HttpOptions(timeout=30000),
                ),
            )

            parsed = _safe_json_parse(response.text or "")
            if isinstance(parsed, list) and len(parsed) > 0:
                return [Recommendation(**item) for item in parsed]

        except Exception as exc:
            logger.error("Gemini community actions error: %s", exc, exc_info=True)

    return [
        Recommendation(
            title="Enforce a no-idling & carpool zone",
            category=RecommendationCategory.COMMUNITY,
            priority=Priority.HIGH,
            recommendation=(
                "Establish a no-idling drop-off rule and coordinate shared commutes " "among neighbours or colleagues."
            ),
            explanation="Idling vehicles emit concentrated NO2 and PM2.5 near entrances and play areas.",
            supporting_data="Grounded in urban traffic emission guidance",
            expected_benefit="Lowers localized tailpipe exhaust around entrances and reduces commute trips",
            action_steps=[
                "Post clear 'Turn Off Engines While Waiting' signage at gates.",
                "Create a shared commute matching sheet for common office/school routes.",
            ],
            is_fallback=True,
        ),
        Recommendation(
            title="Eliminate open waste and dry-leaf burning",
            category=RecommendationCategory.COMMUNITY,
            priority=Priority.HIGH,
            recommendation="Shift from open burning of garden waste to community composting.",
            explanation="Open biomass burning produces dense winter PM2.5 and toxic smoke plumes.",
            supporting_data=None,
            expected_benefit="Prevents acute local smoke episodes in residential blocks",
            action_steps=[
                "Designate a composting pit or municipal green-waste pickup spot.",
                "Notify building staff and security of zero-burning rules.",
            ],
            is_fallback=True,
        ),
    ]


async def explain_impact(impact: ImpactCalculationResult, language: str = "en") -> str:
    """Generate a human-friendly explanation of emission savings."""
    client = _get_client()
    if client is None:
        return _default_impact_explanation(impact)

    try:
        lang_name = LANGUAGE_NAMES.get(language, "English")
        impact_summary = (
            f"Current mode: {impact.current.mode} — {impact.current.annual_co2e_kg} kg CO2e/year\n"
            f"Alternative mode: {impact.alternative.mode} — {impact.alternative.annual_co2e_kg} kg CO2e/year\n"
            f"Annual savings: {impact.annual_savings_kg} kg CO2e\n"
            f"Percentage reduction: {impact.percentage_reduction}%\n"
            f"Equivalent trees offset: {impact.equivalent_trees} trees/year\n"
            f"Disclaimer: {impact.disclaimer}\n"
            f"Respond in: {lang_name}"
        )

        response = await client.aio.models.generate_content(
            model=_MODEL,
            contents=[types.Content(role="user", parts=[types.Part(text=impact_summary)])],
            config=types.GenerateContentConfig(
                system_instruction=IMPACT_EXPLAINER_SYSTEM,
                max_output_tokens=2048,
                temperature=0.7,
                http_options=types.HttpOptions(timeout=30000),
            ),
        )

        return response.text or _default_impact_explanation(impact)

    except Exception as exc:
        logger.error("Gemini impact explanation error: %s", exc, exc_info=True)
        return _default_impact_explanation(impact)


def _default_impact_explanation(impact: ImpactCalculationResult) -> str:
    return (
        f"By switching from {impact.current.mode.replace('_', ' ')} to "
        f"{impact.alternative.mode.replace('_', ' ')}, you could save approximately "
        f"{impact.annual_savings_kg:.1f} kg of CO2e per year ({impact.percentage_reduction}% operational reduction) — "
        f"roughly equivalent to the annual CO2 absorbed by {impact.equivalent_trees:.1f} mature trees. "
        f"{impact.disclaimer}"
    )
