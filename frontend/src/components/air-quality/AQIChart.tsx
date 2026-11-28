import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import type { ForecastHour } from '@/types'

interface AQIChartProps {
  hours: ForecastHour[]
  title: string
  emptyMessage?: string
}

export default function AQIChart({ hours, title, emptyMessage = 'Chart data is currently unavailable.' }: AQIChartProps) {
  const chartData = hours.map((h) => {
    const primary =
      h.indexes.find((i) => i.code === 'us_aqi') ||
      h.indexes.find((i) => i.code === 'ind_cpcb') ||
      h.indexes.find((i) => i.code === 'european_aqi') ||
      h.indexes[0]
    const pm25 = h.pollutants.find((p) => p.code.toLowerCase() === 'pm25')?.concentration ?? null
    const date = new Date(h.date_time)
    const label = Number.isNaN(date.getTime())
      ? h.date_time
      : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    return {
      time: label,
      aqi: primary?.aqi ?? null,
      pm25: pm25 != null ? Number(pm25.toFixed(1)) : null,
      category: primary?.category ?? 'Unknown',
    }
  }).filter((d) => d.aqi != null || d.pm25 != null)

  if (chartData.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground border border-dashed rounded-lg">
        {emptyMessage}
      </div>
    )
  }

  const minAqi = Math.min(...chartData.map((d) => d.aqi ?? 999))
  const maxAqi = Math.max(...chartData.map((d) => d.aqi ?? 0))

  return (
    <div>
      <div className="sr-only">
        {title}. Minimum AQI in period: {minAqi}, Maximum AQI: {maxAqi}.
      </div>
      <div className="h-64 w-full" aria-label={title} role="img">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="time" tick={{ fontSize: 11 }} className="text-muted-foreground" />
            <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                borderColor: 'hsl(var(--border))',
                borderRadius: '0.5rem',
                fontSize: '0.75rem',
              }}
            />
            <Area
              type="monotone"
              dataKey="aqi"
              name="AQI"
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#aqiGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {/* Accessible text summary below chart */}
      <p className="text-xs text-muted-foreground mt-2">
        Range over {chartData.length} hours: lowest AQI {minAqi}, peak AQI {maxAqi}. Modeled estimates.
      </p>
    </div>
  )
}
