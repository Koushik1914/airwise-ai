import { useState, useCallback } from 'react'
import { api } from '../services/api'

interface UseLocationReturn {
  requestLocation: () => void
  location: { lat: number; lon: number } | null
  locationName: string
  loading: boolean
  error: string | null
  hasConsent: boolean
}

export function useLocation(): UseLocationReturn {
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null)
  const [locationName, setLocationName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasConsent, setHasConsent] = useState(false)

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }

    setLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude
        const lon = pos.coords.longitude
        setLocation({ lat, lon })
        setHasConsent(true)

        try {
          const results = await api.searchLocations(`${lat},${lon}`)
          if (results && results.length > 0) {
            setLocationName(results[0].name || results[0].formatted_address)
          } else {
            setLocationName(`${lat.toFixed(2)}, ${lon.toFixed(2)}`)
          }
        } catch {
          setLocationName(`${lat.toFixed(2)}, ${lon.toFixed(2)}`)
        }

        setLoading(false)
      },
      (err) => {
        setLoading(false)
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError('Location permission denied. Please search for your city manually.')
            break
          case err.POSITION_UNAVAILABLE:
            setError('Location information unavailable.')
            break
          case err.TIMEOUT:
            setError('Location request timed out.')
            break
          default:
            setError('Could not get your location.')
        }
      },
      { timeout: 10000, maximumAge: 300000 }
    )
  }, [])

  return { requestLocation, location, locationName, loading, error, hasConsent }
}
