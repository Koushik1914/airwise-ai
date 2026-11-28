# AirWise AI — Environmental Impact Calculation Methodology

## Purpose

The Environmental Impact Calculator computes deterministic operational greenhouse gas (CO2e) estimates for daily commute switches. All numerical calculations are executed in Python (`backend/app/services/emission_calculator.py`); Gemini is used solely to explain the computed numbers.

## Emission Factors & Sources

| Mode | Emission Factor (g CO2e/km) | Unit Basis | Source Attribution |
|---|---:|---|---|
| Petrol Car | 192 | vehicle-km (divided by occupancy) | UK DEFRA 2024 Conversion Factors |
| Diesel Car | 171 | vehicle-km (divided by occupancy) | UK DEFRA 2024 Conversion Factors |
| Motorcycle | 114 | vehicle-km (divided by occupancy) | UK DEFRA 2024 Conversion Factors |
| Electric Vehicle | 53 | vehicle-km (divided by occupancy) | UK DEFRA 2024 / India grid mix |
| Carpooling | 96 (base) | passenger-km (`petrol_car / max(2, occupancy)`) | Derived from DEFRA 2024 |
| Bus | 89 | passenger-km | UK DEFRA 2024 Average local bus |
| Train | 41 | passenger-km | UK DEFRA 2024 National rail |
| Metro | 27 | passenger-km | UITP 2023 Urban rail benchmark |
| Cycling | 0 | operational | Zero tailpipe emissions |
| Walking | 0 | operational | Zero tailpipe emissions |

## Formulas

- `daily_co2e_kg = (adjusted_factor_g_per_km * daily_distance_km) / 1000`
- `monthly_co2e_kg = daily_co2e_kg * travel_days_per_month`
- `annual_co2e_kg = monthly_co2e_kg * 12`
- `percentage_reduction = (annual_savings_kg / current.annual_co2e_kg) * 100`
- `equivalent_trees = max(0, annual_savings_kg) / 21.77` (USDA average 21.77 kg CO2 absorbed per mature tree per year)

## Key Assumptions & Limitations

1. **Operational vs. Lifecycle:** Factors represent operational (tailpipe + electricity generation for EV/metro) emissions, not full vehicle manufacturing or disposal lifecycle emissions.
2. **Vehicle-km vs. Passenger-km:** Private vehicle factors scale down with `vehicle_occupancy`; public transit factors are already expressed per passenger-km.
3. **No Direct AQI Equivalence:** CO2e reductions lower climate-warming emissions and contribute to cleaner urban air over time, but individual commute changes do not equate directly to an immediate, proportional citywide AQI drop.
