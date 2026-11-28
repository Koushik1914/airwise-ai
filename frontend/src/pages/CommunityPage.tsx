import { useState, useEffect, useCallback } from 'react'
import { Users, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import ActionChecklist from '@/components/community/ActionChecklist'
import { useApp } from '@/contexts/AppContext'
import { api } from '@/services/api'
import type { Recommendation, UserProfile } from '@/types'

const COMMUNITY_TYPES = [
  { value: 'residential', label: 'Residential Neighbourhood' },
  { value: 'apartment_association', label: 'Apartment Association (RWA)' },
  { value: 'school', label: 'School & Parent Community' },
  { value: 'office', label: 'Office & Workplace' },
  { value: 'local_commuters', label: 'Local Commuters Group' },
]

const DEFAULT_PROFILE: UserProfile = {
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

export default function CommunityPage() {
  const { userProfile, selectedLocation, language } = useApp()
  const [communityType, setCommunityType] = useState('residential')
  const [actions, setActions] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeLoc = selectedLocation || { lat: 28.6139, lon: 77.209, name: 'New Delhi' }

  const fetchActions = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getCommunityRecommendations({
        profile: { ...(userProfile || DEFAULT_PROFILE), city: activeLoc.name, language },
        latitude: activeLoc.lat,
        longitude: activeLoc.lon,
        community_type: communityType,
      })
      setActions(res)
    } catch (e) {
      setError((e as Error).message || 'Could not load community recommendations.')
    } finally {
      setLoading(false)
    }
  }, [communityType, userProfile, activeLoc.lat, activeLoc.lon, activeLoc.name, language])

  useEffect(() => {
    fetchActions()
  }, [fetchActions])

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              Community Sustainability Action Center
            </CardTitle>
            <CardDescription className="mt-1">
              Collective local initiatives for <strong>{activeLoc.name}</strong> generated with Gemini.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Select value={communityType} onValueChange={setCommunityType}>
              <SelectTrigger className="w-56" aria-label="Select community type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMMUNITY_TYPES.map((ct) => (
                  <SelectItem key={ct.value} value={ct.value}>
                    {ct.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetchActions} disabled={loading} aria-label="Refresh community actions">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </Button>
          </div>
        </CardHeader>
      </Card>

      {error && (
        <div role="alert" className="p-4 rounded-lg border border-destructive/50 bg-destructive/10 text-sm text-destructive flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <>
              <Skeleton className="h-44" />
              <Skeleton className="h-44" />
            </>
          ) : (
            actions.map((act, idx) => (
              <Card key={idx}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-base text-foreground">{act.title}</h3>
                    <Badge variant="secondary" className="capitalize">
                      {act.priority} priority
                    </Badge>
                  </div>
                  <p className="text-sm text-foreground/90">{act.recommendation}</p>
                  <p className="text-xs text-muted-foreground">{act.explanation}</p>
                  <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    Expected Benefit: {act.expected_benefit}
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {act.action_steps.map((step, sIdx) => (
                      <li key={sIdx} className="flex items-start gap-2 text-xs text-foreground/90">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" aria-hidden="true" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div>
          <ActionChecklist />
        </div>
      </div>
    </div>
  )
}
