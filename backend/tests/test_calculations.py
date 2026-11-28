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
