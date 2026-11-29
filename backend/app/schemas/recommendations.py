"""Recommendation and chat-related schemas."""

from __future__ import annotations

from enum import Enum
from typing import Any, Literal

from pydantic import BaseModel, Field

from app.schemas.user import UserProfile


class RecommendationCategory(str, Enum):
    OUTDOOR_ACTIVITY = "outdoor_activity"
    INDOOR_AIR = "indoor_air"
    TRANSPORTATION = "transportation"
    HEALTH = "health"
    COMMUNITY = "community"
    ROUTINE = "routine"


class Priority(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class Recommendation(BaseModel):
    title: str
    category: RecommendationCategory
    priority: Priority
    recommendation: str
    explanation: str
    supporting_data: str | None = None
    expected_benefit: str
    action_steps: list[str]
    safety_notes: str | None = None
    is_fallback: bool = False


class DailyRoutineActivity(BaseModel):
    time_slot: str
    activity: str
    pollution_context: str
    reason: str
    alternative: str | None = None
    expected_benefit: str
    aqi_at_time: int | None = None


class DailyRoutine(BaseModel):
    date: str
    location: str
    activities: list[DailyRoutineActivity]
    overall_advice: str
    best_outdoor_window: str | None = None
    worst_outdoor_period: str | None = None
    is_fallback: bool = False


class IndoorRecommendation(BaseModel):
    category: str  # no_cost, low_cost, equipment
    title: str
    description: str
    implementation_steps: list[str]
    priority: Priority
    cost_estimate: str | None = None
    is_fallback: bool = False


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(max_length=2000)
    history: list[ChatMessage] = Field(default=[], max_length=10)
    user_profile: UserProfile | None = None
    air_quality: dict[str, Any] | None = None
    language: str = "en"


class ChatResponse(BaseModel):
    response: str
    recommendations: list[Recommendation] = []
    is_fallback: bool = False


class RoutineRequest(BaseModel):
    profile: UserProfile
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    forecast_hours: int = Field(24, ge=1, le=48)


class IndoorRequest(BaseModel):
    profile: UserProfile
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class CommunityRequest(BaseModel):
    profile: UserProfile
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    community_type: str = Field("residential", max_length=50)
