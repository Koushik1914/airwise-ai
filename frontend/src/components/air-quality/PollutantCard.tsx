import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { PollutantInfo } from '@/types'

interface PollutantCardProps {
  pollutant: PollutantInfo
}

const POLLUTANT_DESCRIPTIONS: Record<string, string> = {
  pm25: 'Fine particles (<2.5 µm) that penetrate deep into lungs',
  pm10: 'Inhalable coarse particles (<10 µm) from dust and smoke',
  no2: 'Traffic & combustion gas irritating airways',
  o3: 'Ground-level ozone formed by sunlight + emissions',
  co: 'Carbon monoxide from incomplete fuel combustion',
  so2: 'Sulfur dioxide from coal, diesel, and industrial fuel',
}

export default function PollutantCard({ pollutant }: PollutantCardProps) {
  const desc = POLLUTANT_DESCRIPTIONS[pollutant.code.toLowerCase()] || pollutant.full_name

  return (
    <Card
      className={`transition-shadow hover:shadow-md ${
        pollutant.dominant_pollutant ? 'ring-2 ring-emerald-500/70' : ''
      }`}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-foreground">{pollutant.display_name}</p>
            <p className="text-xs text-muted-foreground">{pollutant.full_name}</p>
          </div>
          {pollutant.dominant_pollutant && (
            <Badge className="text-[10px] bg-emerald-600 text-white">Dominant</Badge>
          )}
        </div>

        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-foreground">
            {pollutant.concentration != null ? pollutant.concentration.toFixed(1) : 'N/A'}
          </span>
          {pollutant.concentration != null && (
            <span className="text-xs text-muted-foreground">{pollutant.unit}</span>
          )}
        </div>

        <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{desc}</p>
      </CardContent>
    </Card>
  )
}
