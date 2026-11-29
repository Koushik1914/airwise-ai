"""Impact calculation schemas."""

from __future__ import annotations

from pydantic import BaseModel, Field

from app.schemas.user import TransportMode


class ImpactCalculationRequest(BaseModel):
    current_mode: TransportMode
    alternative_mode: TransportMode
    daily_distance_km: float = Field(gt=0, le=500)
    travel_days_per_month: int = Field(ge=1, le=31, default=22)
    vehicle_occupancy: int = Field(ge=1, le=8, default=1)


class EmissionResult(BaseModel):
    mode: str
    daily_co2e_kg: float
    monthly_co2e_kg: float
    annual_co2e_kg: float
    emission_factor_g_per_km: float
    source: str


class ImpactCalculationResult(BaseModel):
    current: EmissionResult
    alternative: EmissionResult
    daily_savings_kg: float
    monthly_savings_kg: float
    annual_savings_kg: float
    percentage_reduction: float
    equivalent_trees: float
    methodology: str
    assumptions: list[str]
    disclaimer: str


class ImpactRequest(BaseModel):
    calculation: ImpactCalculationRequest
    language: str = "en"


class ImpactResponse(BaseModel):
    result: ImpactCalculationResult
    explanation: str
    language: str = "en"
