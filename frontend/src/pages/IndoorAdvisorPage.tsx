import { useState, useEffect, useCallback } from 'react'
import { Wind, RefreshCw, ShieldAlert, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import IndoorRecommendationCard from '@/components/indoor/IndoorRecommendationCard'
import { useApp } from '@/contexts/AppContext'
import { api } from '@/services/api'
import type { IndoorRecommendation, UserProfile } from '@/types'

const FALLBACK_PROFILE: UserProfile = {
  city: 'New Delhi',
  household_size: 4,
  age_groups: ['adult'],
  has_children: false,
  has_elderly: false,
  respiratory_sensitivity: false,
  transport_mode: 'petrol_car',
  outdoor_exercise: true,
  indoor_cooking: 'moderate',
  has_air_purifier: false,
  budget_preference: 'medium',
  sustainability_goals: [],
  language: 'en',
}

export default function IndoorAdvisorPage() {
  const { userProfile, selectedLocation, language } = useApp()
  const [items, setItems] = useState<IndoorRecommendation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeLoc = selectedLocation || { lat: 28.6139, lon: 77.209, name: 'New Delhi' }

  const loadRecommendations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getIndoorRecommendations({
        profile: { ...(userProfile || FALLBACK_PROFILE), city: activeLoc.name, language },
        latitude: activeLoc.lat,
        longitude: activeLoc.lon,
      })
      setItems(res)
    } catch (e) {
      setError((e as Error).message || 'Could not load indoor recommendations.')
    } finally {
      setLoading(false)
    }
  }, [userProfile, activeLoc.lat, activeLoc.lon, activeLoc.name, language])

  useEffect(() => {
    loadRecommendations()
  }, [loadRecommendations])

  const byCategory = (cat: IndoorRecommendation['category']) =>
    items.filter((i) => i.category === cat)

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Wind className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              Indoor Air Quality Advisor
            </CardTitle>
            <CardDescription className="mt-1">
              Practical indoor strategies for <strong>{activeLoc.name}</strong> grouped by budget tier.
            </CardDescription>
          </div>
          <Button onClick={loadRecommendations} disabled={loading} variant="outline">
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh Advice
          </Button>
        </CardHeader>
      </Card>

      {/* Safety Notice */}
      <div className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 p-3.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <p>
          <strong>Safety &amp; Measurement Note:</strong> Outdoor AQI estimates do not measure actual indoor air quality. Avoid ozone-generating air cleaners and unverified DIY electrical equipment, as indoor ozone irritates lungs.
        </p>
      </div>

      {error && (
        <Card className="border-destructive/50">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <Button size="sm" variant="outline" onClick={loadRecommendations}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : (
        <Tabs defaultValue="no_cost">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="no_cost">No-Cost ({byCategory('no_cost').length})</TabsTrigger>
            <TabsTrigger value="low_cost">Low-Cost ({byCategory('low_cost').length})</TabsTrigger>
            <TabsTrigger value="equipment">Equipment ({byCategory('equipment').length})</TabsTrigger>
          </TabsList>

          {(['no_cost', 'low_cost', 'equipment'] as const).map((cat) => (
            <TabsContent key={cat} value={cat} className="pt-4">
              {byCategory(cat).length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center border border-dashed rounded-lg">
                  No recommendations in this tier right now. Try refreshing or adjusting your budget preference in Profile.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {byCategory(cat).map((rec, idx) => (
                    <IndoorRecommendationCard key={`${cat}-${idx}`} item={rec} />
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}
