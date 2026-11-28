import type {
  LocationResult,
  AirQualityData,
  AirQualityForecast,
  AirQualityHistory,
  ChatRequest,
  ChatResponse,
  DailyRoutine,
  IndoorRecommendation,
  ImpactCalculationRequest,
  ImpactCalculationResult,
  Recommendation,
  UserProfile,
  Language,
} from '../types'

const API_BASE =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '')

async function fetchWithError<T>(url: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 30000)
  try {
    const res = await fetch(`${API_BASE}${url}`, {
      ...options,
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw new Error(err.detail || `HTTP ${res.status}`)
    }
    return res.json() as Promise<T>
  } catch (e) {
    clearTimeout(timeoutId)
    throw e
  }
}

export const api = {
  health: () => fetchWithError<{ status: string; version: string; timestamp: string }>('/health'),

  searchLocations: (q: string) =>
    fetchWithError<LocationResult[]>(`/api/locations/search?q=${encodeURIComponent(q)}`),

  getCurrentAirQuality: (lat: number, lon: number) =>
    fetchWithError<AirQualityData>(`/api/air-quality/current?lat=${lat}&lon=${lon}`),

  getForecast: (lat: number, lon: number, hours = 24) =>
    fetchWithError<AirQualityForecast>(`/api/air-quality/forecast?lat=${lat}&lon=${lon}&hours=${hours}`),

  getHistory: (lat: number, lon: number, hours = 24) =>
    fetchWithError<AirQualityHistory>(`/api/air-quality/history?lat=${lat}&lon=${lon}&hours=${hours}`),

  chat: (body: ChatRequest) =>
    fetchWithError<ChatResponse>('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  generateRoutine: (body: {
    profile: UserProfile
    latitude: number
    longitude: number
    forecast_hours?: number
  }) =>
    fetchWithError<DailyRoutine>('/api/routine/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  getIndoorRecommendations: (body: {
    profile: UserProfile
    latitude: number
    longitude: number
  }) =>
    fetchWithError<IndoorRecommendation[]>('/api/indoor/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  calculateImpact: (body: { calculation: ImpactCalculationRequest; language: Language }) =>
    fetchWithError<{ result: ImpactCalculationResult; explanation: string; language: string }>(
      '/api/impact/calculate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    ),

  getCommunityRecommendations: (body: {
    profile: UserProfile
    latitude: number
    longitude: number
    community_type: string
  }) =>
    fetchWithError<Recommendation[]>('/api/community/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
}
