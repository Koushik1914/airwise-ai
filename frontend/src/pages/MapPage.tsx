import { useEffect, useRef, useState } from 'react'
import { MapPin, Layers, Info, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import LocationSearch from '@/components/location/LocationSearch'
import AQIBadge from '@/components/air-quality/AQIBadge'
import { useApp } from '@/contexts/AppContext'
import { useAirQuality } from '@/hooks/useAirQuality'

declare global {
  interface Window {
    google?: {
      maps: {
        Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
          overlayMapTypes: {
            push: (layer: unknown) => void
            clear: () => void
          }
          setCenter: (pos: { lat: number; lng: number }) => void
        }
        Marker: new (opts: Record<string, unknown>) => {
          setMap: (map: unknown) => void
        }
        ImageMapType: new (opts: Record<string, unknown>) => unknown
        Size: new (w: number, h: number) => unknown
      }
    }
  }
}

const MAPS_KEY = import.meta.env.VITE_MAPS_API_KEY || ''

export default function MapPage() {
  const { selectedLocation, setSelectedLocation } = useApp()
  const activeLoc = selectedLocation || { lat: 28.6139, lon: 77.209, name: 'New Delhi, India' }
  const { data } = useAirQuality(activeLoc.lat, activeLoc.lon)
  const mapRef = useRef<HTMLDivElement>(null)
  const [showHeatmap, setShowHeatmap] = useState(true)
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)

  useEffect(() => {
    if (!MAPS_KEY || MAPS_KEY === 'your_google_maps_api_key_here') {
      setMapError('Google Maps API key not configured. Showing accessible text-based air quality overview below.')
      return
    }

    if (window.google?.maps) {
      setMapReady(true)
      return
    }

    const existing = document.getElementById('google-maps-script')
    if (existing) return

    const script = document.createElement('script')
    script.id = 'google-maps-script'
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(MAPS_KEY)}`
    script.async = true
    script.defer = true
    script.onload = () => setMapReady(true)
    script.onerror = () => setMapError('Could not load Google Maps JavaScript API. Check referrer restrictions or network.')
    document.head.appendChild(script)
  }, [])

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps) return

    const gmaps = window.google.maps
    const map = new gmaps.Map(mapRef.current, {
      center: { lat: activeLoc.lat, lng: activeLoc.lon },
      zoom: 11,
      mapTypeControl: true,
      streetViewControl: false,
    })

    new gmaps.Marker({
      position: { lat: activeLoc.lat, lng: activeLoc.lon },
      map,
      title: `${activeLoc.name} — AQI ${data?.overall_aqi ?? 'N/A'}`,
    })

    if (showHeatmap && MAPS_KEY) {
      const aqTileLayer = new gmaps.ImageMapType({
        getTileUrl: (coord: { x: number; y: number }, zoom: number) =>
          `https://airquality.googleapis.com/v1/mapTypes/UAQI_RED_GREEN/heatmapTiles/${zoom}/${coord.x}/${coord.y}?key=${encodeURIComponent(MAPS_KEY)}`,
        tileSize: new gmaps.Size(256, 256),
        opacity: 0.6,
        name: 'Air Quality Heatmap',
      })
      map.overlayMapTypes.push(aqTileLayer)
    }
  }, [mapReady, activeLoc.lat, activeLoc.lon, activeLoc.name, showHeatmap, data?.overall_aqi])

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
            <Switch id="heatmap-toggle" checked={showHeatmap} onCheckedChange={setShowHeatmap} />
            <Label htmlFor="heatmap-toggle" className="text-sm flex items-center gap-1.5 cursor-pointer">
              <Layers className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Air Quality Heatmap Layer
            </Label>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Map Container */}
        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Interactive Google Map — {activeLoc.name}
              </CardTitle>
              <Badge variant="outline" className="text-xs">Modeled Estimate Layer</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {mapError ? (
              <div className="h-80 rounded-lg border border-dashed border-border bg-muted/40 flex flex-col items-center justify-center p-6 text-center gap-2">
                <AlertCircle className="w-8 h-8 text-amber-500" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">{mapError}</p>
                <p className="text-xs text-muted-foreground">
                  Coordinates: {activeLoc.lat.toFixed(4)}, {activeLoc.lon.toFixed(4)}
                </p>
              </div>
            ) : (
              <div
                ref={mapRef}
                className="h-96 w-full rounded-lg border border-border bg-muted"
                aria-label={`Map showing air quality around ${activeLoc.name}`}
              />
            )}
          </CardContent>
        </Card>

        {/* Accessible Text Alternative & Legend */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Accessible Location Summary</CardTitle>
              <CardDescription>Text alternative to visual map tiles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <AQIBadge aqi={data?.overall_aqi} category={data?.overall_category} />
              <div className="text-xs text-muted-foreground space-y-1">
                <p><strong>Location:</strong> {activeLoc.name}</p>
                <p><strong>Coordinates:</strong> {activeLoc.lat.toFixed(4)}° N, {activeLoc.lon.toFixed(4)}° E</p>
                <p><strong>Dominant Pollutant:</strong> {data?.dominant_pollutant?.toUpperCase() || 'N/A'}</p>
                <p><strong>Last Updated:</strong> {data?.date_time ? new Date(data.date_time).toLocaleString() : 'N/A'}</p>
                <p><strong>Source:</strong> Google Air Quality API (modeled estimate, not physical stations)</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Info className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Heatmap AQI Legend
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-green-500" /> Good (0–50)</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-lime-500" /> Satisfactory (51–100)</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-yellow-500" /> Moderate (101–200)</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-orange-500" /> Poor (201–300)</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-red-500" /> Very Poor (301–400)</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-purple-700" /> Severe (401+)</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
