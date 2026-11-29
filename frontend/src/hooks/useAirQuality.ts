import { useState, useEffect, useRef, useCallback } from 'react'
import type { AirQualityData, AirQualityForecast, AirQualityHistory } from '../types'
import { api } from '../services/api'

interface CacheEntry<T> {
  data: T
  timestamp: number
}

const cache = new Map<string, CacheEntry<unknown>>()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

export function clearAirQualityCache() {
  cache.clear()
}

function getCached<T>(key: string): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    cache.delete(key)
    return null
  }
  return entry.data
}

function setCached<T>(key: string, data: T) {
  cache.set(key, { data, timestamp: Date.now() })
}

export function useAirQuality(lat?: number, lon?: number) {
  const [data, setData] = useState<AirQualityData | null>(null)
  const [forecast, setForecast] = useState<AirQualityForecast | null>(null)
  const [history, setHistory] = useState<AirQualityHistory | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const fetchData = useCallback(
    async (bypassCache = false) => {
      if (lat == null || lon == null) return
      const aqKey = `aq_${lat}_${lon}`
      const fcKey = `fc_${lat}_${lon}`
      const histKey = `hist_${lat}_${lon}`

      const cachedAQ = bypassCache ? null : getCached<AirQualityData>(aqKey)
      const cachedFC = bypassCache ? null : getCached<AirQualityForecast>(fcKey)
      const cachedHist = bypassCache ? null : getCached<AirQualityHistory>(histKey)

      if (cachedAQ && cachedFC && cachedHist) {
        setData(cachedAQ)
        setForecast(cachedFC)
        setHistory(cachedHist)
        return
      }

      if (abortRef.current) abortRef.current.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)

      try {
        const [aqRes, fcRes, histRes] = await Promise.allSettled([
          cachedAQ
            ? Promise.resolve(cachedAQ)
            : api.getCurrentAirQuality(lat, lon, controller.signal),
          cachedFC ? Promise.resolve(cachedFC) : api.getForecast(lat, lon, 24, controller.signal),
          cachedHist
            ? Promise.resolve(cachedHist)
            : api.getHistory(lat, lon, 24, controller.signal),
        ])

        if (controller.signal.aborted) return

        if (aqRes.status === 'fulfilled') {
          setCached(aqKey, aqRes.value)
          setData(aqRes.value)
        } else {
          throw aqRes.reason
        }

        if (fcRes.status === 'fulfilled') {
          setCached(fcKey, fcRes.value)
          setForecast(fcRes.value)
        }

        if (histRes.status === 'fulfilled') {
          setCached(histKey, histRes.value)
          setHistory(histRes.value)
        }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') {
          setError((e as Error).message || 'Failed to fetch air quality data')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    },
    [lat, lon]
  )

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) return fetchData()
      return undefined
    })
    return () => {
      active = false
      abortRef.current?.abort()
    }
  }, [fetchData])

  return { data, forecast, history, loading, error, refetch: () => fetchData(true) }
}
