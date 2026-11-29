import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, RefreshCw, AlertTriangle, Sun, MoonStar, UserCog } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import RoutineTimeline from '@/components/routine/RoutineTimeline'
import { useApp } from '@/hooks/useApp'
import { DEFAULT_LOCATION, DEFAULT_USER_PROFILE } from '@/lib/constants'
import { api } from '@/services/api'
import { toUserErrorMessage } from '@/services/errors'
import type { DailyRoutine, UserProfile } from '@/types'

export default function RoutinePlannerPage() {
  const { userProfile, selectedLocation, language } = useApp()
  const [routine, setRoutine] = useState<DailyRoutine | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeLoc = selectedLocation || DEFAULT_LOCATION
  const activeProfile: UserProfile = {
    ...(userProfile || DEFAULT_USER_PROFILE),
    city: activeLoc.name,
    language,
  }

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.generateRoutine({
        profile: activeProfile,
        latitude: activeLoc.lat,
        longitude: activeLoc.lon,
        forecast_hours: 24,
      })
      setRoutine(res)
    } catch (e) {
      setError(toUserErrorMessage(e, 'Could not generate daily routine.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              Personalized Daily Routine Planner
            </CardTitle>
            <CardDescription className="mt-1">
              Location: <strong>{activeLoc.name}</strong> · Identifies relatively lower-pollution
              periods based on available hourly forecasts (not guaranteed safe exposure).
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/profile">
                <UserCog className="w-4 h-4 mr-1.5" aria-hidden="true" />
                Edit Profile
              </Link>
            </Button>
            <Button onClick={handleGenerate} disabled={loading}>
              <RefreshCw
                className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {routine ? 'Regenerate Routine' : 'Generate Daily Routine'}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {!userProfile && (
        <div className="rounded-lg border border-teal-500/30 bg-teal-50 dark:bg-teal-950/20 px-4 py-3 text-xs text-teal-800 dark:text-teal-300">
          Using default household profile.{' '}
          <Link to="/profile" className="underline font-semibold">
            Customize your family &amp; commute profile
          </Link>{' '}
          for tailored timings.
        </div>
      )}

      {error && (
        <Card role="alert" aria-live="assertive" className="border-destructive/50">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <Button size="sm" variant="outline" onClick={handleGenerate}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && (
        <div
          className="space-y-4"
          role="status"
          aria-live="polite"
          aria-label="Generating personalized routine"
        >
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      )}

      {routine && !loading && (
        <div className="space-y-6">
          {routine.is_fallback && (
            <div
              role="status"
              className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>
                Fallback routine shown: forecast-based optimal windows could not be computed via
                Gemini right now.
              </span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {routine.best_outdoor_window && (
              <Card className="border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/20">
                <CardContent className="p-4 flex items-start gap-3">
                  <Sun
                    className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                      Relatively Lower-Pollution Window
                    </p>
                    <p className="text-sm font-bold text-foreground mt-0.5">
                      {routine.best_outdoor_window}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
            {routine.worst_outdoor_period && (
              <Card className="border-orange-500/40 bg-orange-50/60 dark:bg-orange-950/20">
                <CardContent className="p-4 flex items-start gap-3">
                  <MoonStar
                    className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold uppercase text-orange-700 dark:text-orange-400">
                      Peak Exposure Period to Avoid
                    </p>
                    <p className="text-sm font-bold text-foreground mt-0.5">
                      {routine.worst_outdoor_period}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Overall Daily Guidance ({routine.date})</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {routine.overall_advice}
              </p>
            </CardContent>
          </Card>

          <RoutineTimeline activities={routine.activities} />
        </div>
      )}
    </div>
  )
}
