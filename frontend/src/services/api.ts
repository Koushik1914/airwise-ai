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

import { ApiError } from './errors'

const API_BASE =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '')

const DEFAULT_TIMEOUT_MS = 30000

async function fetchWithError<T>(url: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS)

  const callerSignal = options?.signal
  const onCallerAbort = () => controller.abort()
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort()
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true })
    }
  }

  try {
    const res = await fetch(`${API_BASE}${url}`, {
      ...options,
      signal: controller.signal,
    })
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ detail: 'Request failed' }))) as {
        detail?: string
      }
      const message = err.detail || `HTTP ${res.status}`
      throw new ApiError(message, res.status, message)
    }
    return (await res.json()) as Promise<T>
  } finally {
    clearTimeout(timeoutId)
    callerSignal?.removeEventListener('abort', onCallerAbort)
  }
}

export const api = {
  health: (signal?: AbortSignal) =>
    fetchWithError<{ status: string; version: string; timestamp: string }>('/health', { signal }),

  searchLocations: (q: string, signal?: AbortSignal) =>
    fetchWithError<LocationResult[]>(`/api/locations/search?q=${encodeURIComponent(q)}`, {
      signal,
    }),

  getCurrentAirQuality: (lat: number, lon: number, signal?: AbortSignal) =>
    fetchWithError<AirQualityData>(`/api/air-quality/current?lat=${lat}&lon=${lon}`, { signal }),

  getForecast: (lat: number, lon: number, hours = 24, signal?: AbortSignal) =>
    fetchWithError<AirQualityForecast>(
      `/api/air-quality/forecast?lat=${lat}&lon=${lon}&hours=${hours}`,
      {
        signal,
      }
    ),

  getHistory: (lat: number, lon: number, hours = 24, signal?: AbortSignal) =>
    fetchWithError<AirQualityHistory>(
      `/api/air-quality/history?lat=${lat}&lon=${lon}&hours=${hours}`,
      {
        signal,
      }
    ),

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

  getIndoorRecommendations: (body: { profile: UserProfile; latitude: number; longitude: number }) =>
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
