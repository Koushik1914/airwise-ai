export interface PollutantInfo {
  code: string
  display_name: string
  full_name: string
  concentration?: number | null
  unit: string
  aqi?: number | null
  category?: string | null
  dominant_pollutant: boolean
}

export interface AirQualityIndex {
  code: string
  display_name: string
  aqi?: number | null
  aqi_display?: string | null
  color?: { red?: number; green?: number; blue?: number } | null
  category?: string | null
  dominant_pollutant?: string | null
}

export interface AirQualityData {
  location_name: string
  latitude: number
  longitude: number
  date_time: string
  indexes: AirQualityIndex[]
  pollutants: PollutantInfo[]
  health_recommendations?: Record<string, string> | null
  dominant_pollutant?: string | null
  overall_aqi?: number | null
  overall_category?: string | null
  data_source: string
  is_estimate: boolean
}

export interface ForecastHour {
  date_time: string
  indexes: AirQualityIndex[]
  pollutants: PollutantInfo[]
  dominant_pollutant?: string | null
}

export interface AirQualityForecast {
  location_name: string
  latitude: number
  longitude: number
  forecast_hours: ForecastHour[]
  data_source: string
}

export interface AirQualityHistory {
  location_name: string
  latitude: number
  longitude: number
  hours: ForecastHour[]
  data_source: string
  available: boolean
  limitation_note?: string | null
}

export type TransportMode =
  | 'petrol_car'
  | 'diesel_car'
  | 'motorcycle'
  | 'electric_vehicle'
  | 'bus'
  | 'metro'
  | 'train'
  | 'carpooling'
  | 'cycling'
  | 'walking'

export type AgeGroup = 'infant' | 'child' | 'adult' | 'elderly'
export type BudgetPreference = 'low' | 'medium' | 'high'
export type Language = 'en' | 'hi' | 'te' | 'ta'

export interface UserProfile {
  city: string
  household_size: number
  age_groups: AgeGroup[]
  has_children: boolean
  has_elderly: boolean
  respiratory_sensitivity: boolean
  work_start_hour?: number
  work_end_hour?: number
  commute_distance_km?: number
  transport_mode: TransportMode
  outdoor_exercise: boolean
  indoor_cooking: 'low' | 'moderate' | 'high'
  has_air_purifier: boolean
  budget_preference: BudgetPreference
  sustainability_goals: string[]
  language: Language
}

export interface Recommendation {
  title: string
  category: string
  priority: 'high' | 'medium' | 'low'
  recommendation: string
  explanation: string
  supporting_data?: string | null
  expected_benefit: string
  action_steps: string[]
  safety_notes?: string | null
  is_fallback: boolean
}

export interface DailyRoutineActivity {
  time_slot: string
  activity: string
  pollution_context: string
  reason: string
  alternative?: string | null
  expected_benefit: string
  aqi_at_time?: number | null
}

export interface DailyRoutine {
  date: string
  location: string
  activities: DailyRoutineActivity[]
  overall_advice: string
  best_outdoor_window?: string | null
  worst_outdoor_period?: string | null
  is_fallback: boolean
}

export interface IndoorRecommendation {
  category: 'no_cost' | 'low_cost' | 'equipment'
  title: string
  description: string
  implementation_steps: string[]
  priority: 'high' | 'medium' | 'low'
  cost_estimate?: string | null
  is_fallback?: boolean
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  message: string
  history: ChatMessage[]
  user_profile?: UserProfile | null
  air_quality?: AirQualityData | Record<string, unknown> | null
  language: Language
}

export interface ChatResponse {
  response: string
  recommendations: Recommendation[]
  is_fallback: boolean
}

export interface ImpactCalculationRequest {
  current_mode: TransportMode
  alternative_mode: TransportMode
  daily_distance_km: number
  travel_days_per_month: number
  vehicle_occupancy: number
}

export interface EmissionResult {
  mode: string
  daily_co2e_kg: number
  monthly_co2e_kg: number
  annual_co2e_kg: number
  emission_factor_g_per_km: number
  source: string
}

export interface ImpactCalculationResult {
  current: EmissionResult
  alternative: EmissionResult
  daily_savings_kg: number
  monthly_savings_kg: number
  annual_savings_kg: number
  percentage_reduction: number
  equivalent_trees: number
  methodology: string
  assumptions: string[]
  disclaimer: string
}

export interface LocationResult {
  place_id: string
  name?: string
  formatted_address: string
  latitude: number
  longitude: number
  types?: string[]
}

export interface AppError {
  message: string
  code?: string
  retry?: boolean
}
