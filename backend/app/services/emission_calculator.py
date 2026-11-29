"""Deterministic emission calculator. No external API calls."""

from __future__ import annotations

from typing import TypedDict

from app.schemas.impact import EmissionResult, ImpactCalculationRequest, ImpactCalculationResult
from app.schemas.user import TransportMode


class _FactorEntry(TypedDict):
    factor: int
    source: str


# ---------------------------------------------------------------------------
# Emission factors (g CO2e per vehicle-km)
# Sources: DEFRA 2024, IPCC AR6, UITP 2023, India MoPNG
# ---------------------------------------------------------------------------
EMISSION_FACTORS: dict[str, _FactorEntry] = {
    "petrol_car": {
        "factor": 192,
        "source": "DEFRA 2024: Average petrol car",
    },
    "diesel_car": {
        "factor": 171,
        "source": "DEFRA 2024: Average diesel car",
    },
    "motorcycle": {
        "factor": 114,
        "source": "DEFRA 2024: Average motorcycle",
    },
    "electric_vehicle": {
        "factor": 53,
        "source": "DEFRA 2024: Battery EV (India grid mix)",
    },
    "bus": {
        "factor": 89,
        "source": "DEFRA 2024: Average local bus (per passenger-km)",
    },
    "metro": {
        "factor": 27,
        "source": "UITP 2023: Metro/urban rail average",
    },
    "train": {
        "factor": 41,
        "source": "DEFRA 2024: National rail average",
    },
    "carpooling": {
        "factor": 96,
        "source": "Calculated: petrol_car / 2 occupants",
    },
    "cycling": {
        "factor": 0,
        "source": "Zero operational emissions",
    },
    "walking": {
        "factor": 0,
        "source": "Zero operational emissions",
    },
}

# USDA: average tree absorbs ~21.77 kg CO2 per year
_KG_CO2_PER_TREE_PER_YEAR = 21.77

_METHODOLOGY = (
    "Emissions calculated using documented emission factors from DEFRA 2024 Greenhouse Gas Conversion "
    "Factors, UITP 2023 metro benchmarks, and IPCC AR6 lifecycle data. "
    "Factors represent grams of CO2-equivalent per vehicle-kilometre (or passenger-kilometre for public "
    "transport). Carpooling emissions are divided equally by number of occupants. "
    "Equivalent trees are based on USDA estimate of 21.77 kg CO2 absorbed per tree per year."
)

_DISCLAIMER = (
    "These calculations are estimates based on average fleet emission factors and may not reflect your "
    "specific vehicle, local grid mix, or driving conditions. Actual savings will vary. "
    "This tool is intended for awareness and decision support, not regulatory reporting."
)


def _get_factor(mode: TransportMode | str) -> tuple[float, str]:
    """Return (emission_factor_g_per_km, source_string) for a mode."""
    key = mode.value if isinstance(mode, TransportMode) else str(mode)
    if key not in EMISSION_FACTORS:
        raise ValueError(f"Unknown transport mode: {key!r}")
    entry = EMISSION_FACTORS[key]
    return float(entry["factor"]), entry["source"]


def calculate_emissions(
    mode: TransportMode | str,
    distance_km: float,
    occupancy: int = 1,
    travel_days_per_month: int = 22,
) -> EmissionResult:
    """Calculate emissions for a single transport mode."""
    factor_g, source = _get_factor(mode)

    # For carpooling, divide by actual occupancy (minimum 2)
    effective_occupancy = max(1, occupancy)
    if (isinstance(mode, TransportMode) and mode == TransportMode.CARPOOLING) or mode == "carpooling":
        effective_occupancy = max(2, effective_occupancy)

    # Adjust factor for occupancy (applies to private modes)
    adjusted_factor = factor_g / effective_occupancy if effective_occupancy > 1 else factor_g

    daily_g = adjusted_factor * distance_km
    daily_kg = daily_g / 1000.0
    monthly_kg = daily_kg * travel_days_per_month
    annual_kg = monthly_kg * 12.0

    return EmissionResult(
        mode=mode.value if isinstance(mode, TransportMode) else str(mode),
        daily_co2e_kg=round(daily_kg, 4),
        monthly_co2e_kg=round(monthly_kg, 3),
        annual_co2e_kg=round(annual_kg, 2),
        emission_factor_g_per_km=round(adjusted_factor, 2),
        source=source,
    )


def calculate_impact(request: ImpactCalculationRequest) -> ImpactCalculationResult:
    """Compare current vs alternative transport mode and return savings."""
    current = calculate_emissions(
        request.current_mode,
        request.daily_distance_km,
        request.vehicle_occupancy,
        request.travel_days_per_month,
    )
    alternative = calculate_emissions(
        request.alternative_mode,
        request.daily_distance_km,
        request.vehicle_occupancy,
        request.travel_days_per_month,
    )

    daily_savings = round(current.daily_co2e_kg - alternative.daily_co2e_kg, 4)
    monthly_savings = round(current.monthly_co2e_kg - alternative.monthly_co2e_kg, 3)
    annual_savings = round(current.annual_co2e_kg - alternative.annual_co2e_kg, 2)

    pct_reduction = 0.0
    if current.annual_co2e_kg > 0:
        pct_reduction = round((annual_savings / current.annual_co2e_kg) * 100, 1)

    equivalent_trees = round(max(0.0, annual_savings) / _KG_CO2_PER_TREE_PER_YEAR, 2)

    assumptions = [
        f"Daily commute distance: {request.daily_distance_km} km",
        f"Travel days per month: {request.travel_days_per_month}",
        f"Vehicle occupancy: {request.vehicle_occupancy} person(s)",
        f"Current mode emission factor: {current.emission_factor_g_per_km} g CO2e/km",
        f"Alternative mode emission factor: {alternative.emission_factor_g_per_km} g CO2e/km",
        "Annual calculation: monthly savings × 12",
        "Equivalent trees based on USDA estimate (21.77 kg CO2/tree/year)",
    ]

    return ImpactCalculationResult(
        current=current,
        alternative=alternative,
        daily_savings_kg=daily_savings,
        monthly_savings_kg=monthly_savings,
        annual_savings_kg=annual_savings,
        percentage_reduction=pct_reduction,
        equivalent_trees=equivalent_trees,
        methodology=_METHODOLOGY,
        assumptions=assumptions,
        disclaimer=_DISCLAIMER,
    )
