"""User profile schemas."""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, Field


class AgeGroup(str, Enum):
    INFANT = "infant"
    CHILD = "child"
    ADULT = "adult"
    ELDERLY = "elderly"


class TransportMode(str, Enum):
    PETROL_CAR = "petrol_car"
    DIESEL_CAR = "diesel_car"
    MOTORCYCLE = "motorcycle"
    ELECTRIC_VEHICLE = "electric_vehicle"
    BUS = "bus"
    METRO = "metro"
    TRAIN = "train"
    CARPOOLING = "carpooling"
    CYCLING = "cycling"
    WALKING = "walking"


class BudgetPreference(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class UserProfile(BaseModel):
    city: str = Field(max_length=100)
    household_size: int = Field(ge=1, le=20, default=4)
    age_groups: list[AgeGroup] = []
    has_children: bool = False
    has_elderly: bool = False
    respiratory_sensitivity: bool = False
    work_start_hour: int | None = Field(default=None, ge=0, le=23)
    work_end_hour: int | None = Field(default=None, ge=0, le=23)
    commute_distance_km: float | None = Field(default=None, ge=0, le=200)
    transport_mode: TransportMode = TransportMode.PETROL_CAR
    outdoor_exercise: bool = True
    indoor_cooking: str = "moderate"  # low, moderate, high
    has_air_purifier: bool = False
    budget_preference: BudgetPreference = BudgetPreference.MEDIUM
    sustainability_goals: list[str] = []
    language: str = "en"
