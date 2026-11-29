import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin, Layers, Info } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import LocationSearch from '@/components/location/LocationSearch'
import AQIBadge from '@/components/air-quality/AQIBadge'
import { useApp } from '@/hooks/useApp'
import { useAirQuality } from '@/hooks/useAirQuality'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { getAQICategory } from '@/lib/utils'

export default function MapPage() {
  const { selectedLocation, setSelectedLocation } = useApp()
  const activeLoc = selectedLocation || DEFAULT_LOCATION
  const { data } = useAirQuality(activeLoc.lat, activeLoc.lon)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const [showOverlay, setShowOverlay] = useState(true)

  useEffect(() => {
    if (!mapContainerRef.current) return

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove()
      mapInstanceRef.current = null
    }

    const map = L.map(mapContainerRef.current, {
      center: [activeLoc.lat, activeLoc.lon],
      zoom: 11,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map)

    const aqi = data?.overall_aqi ?? null
    const colorInfo = aqi != null ? getAQICategory(aqi) : null
    const fillColor = colorInfo?.color || '#10b981'

    if (showOverlay) {
      L.circle([activeLoc.lat, activeLoc.lon], {
        radius: 6500,
        color: fillColor,
        fillColor,
        fillOpacity: 0.22,
        weight: 2,
      }).addTo(map)
    }

    const marker = L.circleMarker([activeLoc.lat, activeLoc.lon], {
      radius: 10,
      color: '#ffffff',
      weight: 2,
      fillColor,
      fillOpacity: 0.95,
    }).addTo(map)

    const popupText = `<strong>${activeLoc.name}</strong><br/>US AQI: ${aqi ?? 'Loading...'} ${
      data?.overall_category ? `(${data.overall_category})` : ''
    }<br/>Dominant: ${data?.dominant_pollutant?.toUpperCase() ?? 'N/A'}`
    marker.bindPopup(popupText).openPopup()

    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
    }
  }, [
    activeLoc.lat,
    activeLoc.lon,
    activeLoc.name,
    showOverlay,
    data?.overall_aqi,
    data?.overall_category,
    data?.dominant_pollutant,
  ])

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex-1 max-w-md">
            <LocationSearch
              onSelect={(loc) =>
                setSelectedLocation({
                  lat: loc.latitude,
                  lon: loc.longitude,
                  name: loc.name || loc.formatted_address,
                })
              }
            />
          </div>
          <div className="flex items-center gap-2.5">
            <Switch id="overlay-toggle" checked={showOverlay} onCheckedChange={setShowOverlay} />
            <Label
              htmlFor="overlay-toggle"
              className="text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              AQI Dispersion Radius Overlay
            </Label>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Interactive Air Quality Map — {activeLoc.name}
              </CardTitle>
              <Badge variant="outline" className="text-xs">
                Modeled CAMS Estimate
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div
              ref={mapContainerRef}
              role="region"
              className="h-96 w-full rounded-lg border border-border z-0"
              aria-label={`Interactive OpenStreetMap showing air quality around ${activeLoc.name}`}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Accessible Location Summary</CardTitle>
              <CardDescription>Text alternative to visual map</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <AQIBadge
                aqi={data?.overall_aqi}
                category={data?.overall_category}
                standardName={data?.indexes[0]?.display_name || 'US AQI (EPA)'}
              />
              <div className="text-xs text-muted-foreground space-y-1">
                <p>
                  <strong>Location:</strong> {activeLoc.name}
                </p>
                <p>
                  <strong>Coordinates:</strong> {activeLoc.lat.toFixed(4)}° N,{' '}
                  {activeLoc.lon.toFixed(4)}° E
                </p>
                <p>
                  <strong>Dominant Pollutant:</strong>{' '}
                  {data?.dominant_pollutant?.toUpperCase() || 'N/A'}
                </p>
                <p>
                  <strong>Last Updated:</strong>{' '}
                  {data?.date_time ? new Date(data.date_time).toLocaleString() : 'N/A'}
                </p>
                <p>
                  <strong>Environmental Data:</strong>{' '}
                  {data?.data_source ||
                    'Open-Meteo Air Quality API (modeled estimate, not a physical monitoring station)'}
                </p>
                <p>
                  <strong>Map Tiles:</strong> OpenStreetMap contributors via Leaflet
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Info className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                US EPA AQI Legend
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-green-500" /> Good (0–50)
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-yellow-500" /> Moderate (51–100)
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-orange-500" /> Unhealthy for Sensitive Groups
                (101–150)
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-red-500" /> Unhealthy (151–200)
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-purple-600" /> Very Unhealthy (201–300)
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-rose-900" /> Hazardous (301+)
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
