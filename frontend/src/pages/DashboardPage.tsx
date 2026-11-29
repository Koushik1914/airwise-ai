import { useEffect } from 'react'
import { LocateFixed, RefreshCw, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import LocationSearch from '@/components/location/LocationSearch'
import PollutantCard from '@/components/air-quality/PollutantCard'
import AQIChart from '@/components/air-quality/AQIChart'
import HealthRecommendations from '@/components/air-quality/HealthRecommendations'
import DashboardCurrentCard from '@/components/dashboard/DashboardCurrentCard'
import { useApp } from '@/hooks/useApp'
import { useAirQuality } from '@/hooks/useAirQuality'
import { useLocation as useBrowserLocation } from '@/hooks/useLocation'
import { DEFAULT_LOCATION, selectPrimaryIndex } from '@/lib/constants'
import { getTranslations } from '@/i18n/translations'

export default function DashboardPage() {
  const { selectedLocation, setSelectedLocation, setAirQuality, userProfile, language } = useApp()
  const t = getTranslations(language)
  const activeLoc = selectedLocation || DEFAULT_LOCATION
  const { data, forecast, history, loading, error, refetch } = useAirQuality(
    activeLoc.lat,
    activeLoc.lon
  )
  const {
    requestLocation,
    location: gpsLoc,
    locationName: gpsName,
    loading: gpsLoading,
    error: gpsError,
  } = useBrowserLocation()

  useEffect(() => {
    if (!selectedLocation) {
      setSelectedLocation(DEFAULT_LOCATION)
    }
  }, [selectedLocation, setSelectedLocation])

  useEffect(() => {
    if (data) {
      setAirQuality({ ...data, location_name: activeLoc.name })
    }
  }, [data, activeLoc.name, setAirQuality])

  useEffect(() => {
    if (gpsLoc) {
      setSelectedLocation({
        lat: gpsLoc.lat,
        lon: gpsLoc.lon,
        name: gpsName || `${gpsLoc.lat.toFixed(2)}, ${gpsLoc.lon.toFixed(2)}`,
      })
    }
  }, [gpsLoc, gpsName, setSelectedLocation])

  const primaryIndex = selectPrimaryIndex(data?.indexes)

  const bestForecastHour = forecast?.forecast_hours
    .map((h) => ({
      time: h.date_time,
      aqi: selectPrimaryIndex(h.indexes)?.aqi ?? null,
    }))
    .filter((h) => h.aqi != null)
    .sort((a, b) => (a.aqi ?? 999) - (b.aqi ?? 999))[0]

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1">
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
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={requestLocation}
              disabled={gpsLoading}
              aria-label="Detect my current location using browser geolocation"
            >
              <LocateFixed className="w-4 h-4 mr-2" aria-hidden="true" />
              {gpsLoading ? 'Locating...' : t.use_my_location}
            </Button>
            <Button
              variant="outline"
              onClick={refetch}
              disabled={loading}
              aria-label="Refresh air quality data"
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>
        </CardContent>
        {gpsError && (
          <div className="px-4 pb-3 text-xs text-amber-600 dark:text-amber-400" role="alert">
            {gpsError}
          </div>
        )}
      </Card>

      {error && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-sm text-foreground">
                  Unable to fetch live air quality data
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{error}</p>
              </div>
            </div>
            <Button onClick={refetch} variant="outline" size="sm">
              {t.retry}
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && !data && (
        <div className="space-y-4" aria-label="Loading air quality dashboard">
          <Skeleton className="h-32 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
        </div>
      )}

      {data && (
        <>
          <DashboardCurrentCard
            data={data}
            locationName={activeLoc.name}
            primaryIndex={primaryIndex}
            userProfile={userProfile}
            bestForecastHour={bestForecastHour}
            labels={t}
          />

          <section aria-labelledby="pollutants-heading" className="space-y-3">
            <h2 id="pollutants-heading" className="text-lg font-bold text-foreground">
              Pollutant Concentrations
            </h2>
            {data.pollutants.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No individual pollutant measurements returned for this coordinate.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.pollutants.map((p) => (
                  <PollutantCard key={p.code} pollutant={p} />
                ))}
              </div>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pollution Trends &amp; Forecasts</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="forecast">
                <TabsList>
                  <TabsTrigger value="forecast">{t.hourly_forecast}</TabsTrigger>
                  <TabsTrigger value="history">{t.historical_trends}</TabsTrigger>
                </TabsList>
                <TabsContent value="forecast" className="pt-4">
                  <AQIChart
                    hours={forecast?.forecast_hours || []}
                    title={t.hourly_forecast}
                    emptyMessage="Hourly forecast data is temporarily unavailable for this location."
                  />
                </TabsContent>
                <TabsContent value="history" className="pt-4">
                  {history && !history.available && history.limitation_note ? (
                    <div className="p-4 rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300">
                      {history.limitation_note}
                    </div>
                  ) : (
                    <AQIChart
                      hours={history?.hours || []}
                      title={t.historical_trends}
                      emptyMessage="Historical trend data is currently unavailable."
                    />
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <section aria-labelledby="health-heading" className="space-y-3">
            <h2 id="health-heading" className="text-lg font-bold text-foreground">
              {t.health_recommendations}
            </h2>
            <HealthRecommendations recommendations={data.health_recommendations} />
          </section>
        </>
      )}
    </div>
  )
}
