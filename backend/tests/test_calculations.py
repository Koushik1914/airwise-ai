"""Unit tests for deterministic emission impact calculator."""

from __future__ import annotations

import pytest

from app.schemas.impact import ImpactCalculationRequest
from app.schemas.user import TransportMode
from app.services.emission_calculator import EMISSION_FACTORS, calculate_emissions, calculate_impact


def test_all_transport_modes_have_factors() -> None:
    for mode in TransportMode:
        assert mode.value in EMISSION_FACTORS
        assert "factor" in EMISSION_FACTORS[mode.value]
        assert "source" in EMISSION_FACTORS[mode.value]


def test_zero_emissions_for_active_modes() -> None:
    for mode in (TransportMode.CYCLING, TransportMode.WALKING):
        res = calculate_emissions(mode, distance_km=10.0, occupancy=1, travel_days_per_month=20)
        assert res.daily_co2e_kg == 0.0
        assert res.monthly_co2e_kg == 0.0
        assert res.annual_co2e_kg == 0.0
        assert res.emission_factor_g_per_km == 0.0


def test_carpooling_divides_emissions_by_occupancy() -> None:
    res2 = calculate_emissions(TransportMode.CARPOOLING, distance_km=10.0, occupancy=2)
    res4 = calculate_emissions(TransportMode.CARPOOLING, distance_km=10.0, occupancy=4)
    assert res4.daily_co2e_kg == pytest.approx(res2.daily_co2e_kg / 2, rel=1e-3)


def test_impact_calculation_petrol_to_metro() -> None:
    req = ImpactCalculationRequest(
        current_mode=TransportMode.PETROL_CAR,
        alternative_mode=TransportMode.METRO,
        daily_distance_km=20.0,
        travel_days_per_month=22,
        vehicle_occupancy=1,
    )
    res = calculate_impact(req)
    # 192 g/km * 20 km = 3.84 kg/day; Metro: 27 * 20 = 0.54 kg/day; savings = 3.30 kg/day
    assert res.current.daily_co2e_kg == pytest.approx(3.84, rel=1e-3)
    assert res.alternative.daily_co2e_kg == pytest.approx(0.54, rel=1e-3)
    assert res.daily_savings_kg == pytest.approx(3.30, rel=1e-3)
    assert res.monthly_savings_kg == pytest.approx(3.30 * 22, rel=1e-3)
    assert res.annual_savings_kg == pytest.approx(3.30 * 22 * 12, rel=1e-3)
    assert res.percentage_reduction == pytest.approx(85.9, abs=0.2)
    assert res.equivalent_trees == pytest.approx(res.annual_savings_kg / 21.77, abs=0.05)


def test_invalid_mode_raises_value_error() -> None:
    with pytest.raises(ValueError, match="Unknown transport mode"):
        calculate_emissions("rocket_ship", distance_km=10.0)


def test_boundary_distance_values() -> None:
    res_min = calculate_emissions(TransportMode.PETROL_CAR, distance_km=0.1, travel_days_per_month=1)
    assert res_min.daily_co2e_kg > 0
    assert res_min.annual_co2e_kg == pytest.approx(res_min.monthly_co2e_kg * 12, abs=0.05)


@pytest.mark.parametrize(
    ("mode", "distance", "days", "occupancy"),
    [
        (TransportMode.DIESEL_CAR, 15.0, 20, 1),
        (TransportMode.ELECTRIC_VEHICLE, 25.0, 22, 1),
        (TransportMode.BUS, 12.0, 24, 1),
        (TransportMode.MOTORCYCLE, 8.0, 20, 1),
        (TransportMode.TRAIN, 30.0, 18, 1),
        (TransportMode.PETROL_CAR, 0.0, 22, 1),
    ],
)
def test_calculate_emissions_parameterized_modes(
    mode: TransportMode, distance: float, days: int, occupancy: int
) -> None:
    res = calculate_emissions(mode, distance_km=distance, occupancy=occupancy, travel_days_per_month=days)
    assert res.daily_co2e_kg >= 0
    assert res.monthly_co2e_kg == pytest.approx(res.daily_co2e_kg * days, abs=0.02)


def test_equal_and_higher_alternative_impact_calculations() -> None:
    # Switching between two zero-emission active modes yields 0% reduction
    zero_diff = calculate_impact(
        ImpactCalculationRequest(
            current_mode=TransportMode.WALKING,
            alternative_mode=TransportMode.CYCLING,
            daily_distance_km=5.0,
            travel_days_per_month=20,
            vehicle_occupancy=1,
        )
    )
    assert zero_diff.percentage_reduction == 0.0
    assert zero_diff.daily_savings_kg == 0.0

    # Switching from bus (low factor) to petrol car (high factor) yields negative savings
    worse_alt = calculate_impact(
        ImpactCalculationRequest(
            current_mode=TransportMode.BUS,
            alternative_mode=TransportMode.PETROL_CAR,
            daily_distance_km=10.0,
            travel_days_per_month=20,
            vehicle_occupancy=1,
        )
    )
    assert worse_alt.daily_savings_kg < 0
    assert worse_alt.equivalent_trees == 0.0
