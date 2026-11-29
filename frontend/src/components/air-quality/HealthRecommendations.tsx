import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { HeartPulse, Users, Baby, Dumbbell, Home } from 'lucide-react'

interface HealthRecommendationsProps {
  recommendations?: Record<string, string> | null
}

const GROUP_LABELS: Record<string, { label: string; icon: typeof Users }> = {
  generalPopulation: { label: 'General Public', icon: Users },
  elderly: { label: 'Elderly Adults', icon: HeartPulse },
  lungDiseasePopulation: { label: 'Respiratory Sensitivity', icon: HeartPulse },
  heartDiseasePopulation: { label: 'Heart Conditions', icon: HeartPulse },
  athletes: { label: 'Outdoor Exercise', icon: Dumbbell },
  pregnantWomen: { label: 'Pregnant Women', icon: HeartPulse },
  children: { label: 'Children & Infants', icon: Baby },
}

export default function HealthRecommendations({ recommendations }: HealthRecommendationsProps) {
  if (!recommendations || Object.keys(recommendations).length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Home className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            General Air Quality Guidance
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Monitor live AQI before planning strenuous outdoor activity, keep indoor spaces ventilated
          during lower-pollution periods, and consult a healthcare professional if you experience
          respiratory discomfort.
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <HeartPulse className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          Health Guidance by Group
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {Object.entries(recommendations).map(([key, text]) => {
          const meta = GROUP_LABELS[key] || { label: key, icon: Users }
          const Icon = meta.icon
          return (
            <div key={key} className="rounded-lg border border-border p-3 bg-muted/30">
              <div className="flex items-center gap-2 font-semibold text-sm text-foreground mb-1">
                <Icon className="w-4 h-4 text-emerald-600 flex-shrink-0" aria-hidden="true" />
                <span>{meta.label}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{text}</p>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
