import { getAQICategory } from '@/lib/utils'
import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react'

interface AQIBadgeProps {
  aqi?: number | null
  category?: string | null
  standardName?: string | null
  size?: 'sm' | 'lg'
}

export default function AQIBadge({ aqi, category, standardName, size = 'lg' }: AQIBadgeProps) {
  if (aqi == null) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 p-4 text-center">
        <span className="text-2xl font-bold text-muted-foreground">N/A</span>
        <p className="text-xs text-muted-foreground mt-1">AQI Unavailable</p>
      </div>
    )
  }

  const info = getAQICategory(aqi)
  const displayCategory = category || info.category

  const Icon = aqi <= 100 ? ShieldCheck : aqi <= 200 ? AlertTriangle : ShieldAlert

  if (size === 'sm') {
    return (
      <span
        aria-label={`AQI ${aqi}, ${displayCategory}`}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${info.bgColor} ${info.textColor}`}
      >
        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
        <span>
          AQI {aqi} · {displayCategory}
        </span>
      </span>
    )
  }

  return (
    <div
      role="status"
      aria-label={`Current Air Quality Index is ${aqi}, rated ${displayCategory}`}
      className={`rounded-xl border p-5 flex items-center gap-4 ${info.bgColor} border-current/20`}
    >
      <div
        className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center text-white shadow-sm flex-shrink-0"
        style={{ backgroundColor: info.color }}
      >
        <span className="text-3xl font-extrabold leading-none">{aqi}</span>
        <span className="text-[10px] uppercase tracking-wider mt-1 opacity-90">AQI</span>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Icon className={`w-5 h-5 ${info.textColor}`} aria-hidden="true" />
          <span className={`text-xl font-bold ${info.textColor}`}>{displayCategory}</span>
        </div>
        {standardName && (
          <p className="text-xs text-muted-foreground mt-1">
            Standard: <span className="font-medium text-foreground">{standardName}</span>
          </p>
        )}
      </div>
    </div>
  )
}
