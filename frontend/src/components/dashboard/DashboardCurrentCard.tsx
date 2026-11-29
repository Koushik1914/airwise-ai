import { Link } from 'react-router-dom'
import { MapPin, Clock, Info, Bot, Calendar, Calculator } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import AQIBadge from '@/components/air-quality/AQIBadge'
import type { AirQualityData, AirQualityIndex, UserProfile } from '@/types'

interface DashboardCurrentCardProps {
  data: AirQualityData
  locationName: string
  primaryIndex?: AirQualityIndex
  userProfile: UserProfile | null
  bestForecastHour?: { time: string; aqi: number | null }
  labels: {
    current_aqi: string
    modeled_estimate: string
    dominant_pollutant: string
    ask_assistant: string
  }
}

export default function DashboardCurrentCard({
  data,
  locationName,
  primaryIndex,
  userProfile,
  bestForecastHour,
  labels,
}: DashboardCurrentCardProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                {locationName}
              </CardTitle>
              <CardDescription className="mt-1 flex flex-wrap items-center gap-2">
                <span>{labels.current_aqi}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Updated {new Date(data.date_time).toLocaleString()}
                </span>
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              <Info className="w-3 h-3 mr-1" aria-hidden="true" />
              {labels.modeled_estimate}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <AQIBadge
            aqi={data.overall_aqi}
            category={data.overall_category}
            standardName={primaryIndex?.display_name || primaryIndex?.code}
          />

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
            <span>
              <strong>{labels.dominant_pollutant}:</strong>{' '}
              {data.dominant_pollutant?.toUpperCase() || 'Not specified'}
            </span>
            <span>·</span>
            <span>
              <strong>Available Standards:</strong>{' '}
              {data.indexes
                .map((i) => `${i.display_name || i.code} (${i.aqi ?? 'N/A'})`)
                .join(' | ')}
            </span>
            <span>·</span>
            <span>
              <strong>Source:</strong> {data.data_source}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Today&apos;s Smart Actions</CardTitle>
          <CardDescription>
            {userProfile
              ? `Tailored for ${userProfile.household_size} member(s)`
              : 'Set up a family profile for tailored advice'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {bestForecastHour && (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/30 p-3 text-xs">
              <strong className="text-emerald-800 dark:text-emerald-300">
                Relatively Lower-Pollution Window:
              </strong>{' '}
              Around{' '}
              {new Date(bestForecastHour.time).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              (Est. AQI {bestForecastHour.aqi})
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Button asChild size="sm" className="justify-start">
              <Link to="/assistant">
                <Bot className="w-4 h-4 mr-2" aria-hidden="true" />
                {labels.ask_assistant}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="justify-start">
              <Link to="/routine">
                <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
                Plan Today&apos;s Routine
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="justify-start">
              <Link to="/calculator">
                <Calculator className="w-4 h-4 mr-2" aria-hidden="true" />
                Compare Commute CO2e
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
