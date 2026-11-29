import { renderHook, waitFor, act } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { api } from '@/services/api'
import { ApiError, toUserErrorMessage } from '@/services/errors'
import { selectPrimaryIndex } from '@/lib/constants'
import { AQI_LEVELS, findAQILevel } from '@/lib/aqi'
import { useAirQuality, clearAirQualityCache } from '@/hooks/useAirQuality'
import { useLocation } from '@/hooks/useLocation'
import { getAQICategory, formatAQI } from '@/lib/utils'

describe('API client, constants, utils, and useAirQuality hook', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.clearAllMocks()
    clearAirQualityCache()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('throws typed ApiError on non-OK HTTP responses and resolves JSON on 200', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })
    )

    await expect(api.searchLocations('Delhi')).rejects.toMatchObject({
      name: 'ApiError',
      status: 429,
      message: 'Rate limit exceeded',
    })

    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ status: 'healthy', version: '1.0.0', timestamp: 'now' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )
    const h = await api.health()
    expect(h.status).toBe('healthy')
  })

  it('handles already-aborted caller signals cleanly', async () => {
    const controller = new AbortController()
    controller.abort()

    globalThis.fetch = vi.fn().mockImplementation((_url, init?: RequestInit) => {
      if (init?.signal?.aborted) {
        return Promise.reject(new DOMException('Aborted', 'AbortError'))
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    await expect(api.searchLocations('Delhi', controller.signal)).rejects.toThrow()
  })

  it('selects primary index in priority order and formats user errors safely', () => {
    expect(selectPrimaryIndex(undefined)).toBeUndefined()
    expect(selectPrimaryIndex([])).toBeUndefined()
    expect(
      selectPrimaryIndex([
        { code: 'european_aqi', display_name: 'EAQI', aqi: 45 },
        { code: 'us_aqi', display_name: 'US AQI', aqi: 120 },
      ])?.code
    ).toBe('us_aqi')

    expect(
      toUserErrorMessage(new ApiError('Bad req', 400, 'Invalid coordinates'), 'Fallback')
    ).toBe('Invalid coordinates')
    expect(toUserErrorMessage('unexpected', 'Fallback msg')).toBe('Fallback msg')

    expect(formatAQI(null)).toBe('N/A')
    expect(formatAQI(185)).toBe('185')
    expect(getAQICategory(30).category).toBe('Good')
    expect(getAQICategory(350).category).toBe('Hazardous')
    expect(AQI_LEVELS).toHaveLength(6)
    expect(findAQILevel(175).severity).toBe('unhealthy')
  })

  it('handles browser geolocation permission error cleanly in useLocation', () => {
    const originalGeo = navigator.geolocation
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_ok: PositionCallback, err: PositionErrorCallback) => {
          err({
            code: 1,
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
            message: 'Denied',
          } as GeolocationPositionError)
        },
      },
    })
    try {
      const { result } = renderHook(() => useLocation())
      act(() => {
        result.current.requestLocation()
      })
      expect(result.current.error).toMatch(/permission denied/i)
    } finally {
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: originalGeo })
    }
  })

  it('caches fetched AQI data and bypasses cache on refetch', async () => {
    const aqPayload = {
      location_name: 'Delhi',
      latitude: 28.6,
      longitude: 77.2,
      date_time: '2026-11-29T05:00:00Z',
      indexes: [{ code: 'us_aqi', display_name: 'US AQI', aqi: 180, category: 'Unhealthy' }],
      pollutants: [],
      overall_aqi: 180,
      overall_category: 'Unhealthy',
      data_source: 'Open-Meteo',
      is_estimate: true,
    }
    const fcPayload = {
      location_name: 'Delhi',
      latitude: 28.6,
      longitude: 77.2,
      forecast_hours: [],
    }
    const histPayload = {
      location_name: 'Delhi',
      latitude: 28.6,
      longitude: 77.2,
      hours: [],
      available: true,
    }

    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/current')) {
        return Promise.resolve(new Response(JSON.stringify(aqPayload), { status: 200 }))
      }
      if (url.includes('/forecast')) {
        return Promise.resolve(new Response(JSON.stringify(fcPayload), { status: 200 }))
      }
      return Promise.resolve(new Response(JSON.stringify(histPayload), { status: 200 }))
    })
    globalThis.fetch = fetchMock

    const { result } = renderHook(() => useAirQuality(28.6, 77.2))
    await waitFor(() => expect(result.current.data?.overall_aqi).toBe(180))
    expect(fetchMock).toHaveBeenCalledTimes(3)

    await act(async () => {
      await result.current.refetch()
    })
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })
})
