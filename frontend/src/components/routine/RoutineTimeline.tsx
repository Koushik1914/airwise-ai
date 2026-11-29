import { Clock, AlertCircle, CheckCircle2, ArrowRightLeft } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getAQICategory } from '@/lib/utils'
import type { DailyRoutineActivity } from '@/types'

interface RoutineTimelineProps {
  activities: DailyRoutineActivity[]
}

export default function RoutineTimeline({ activities }: RoutineTimelineProps) {
  if (activities.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-6 text-center">
        No routine items generated yet. Click &ldquo;Generate Daily Routine&rdquo; to create your
        plan.
      </p>
    )
  }

  return (
    <ol className="relative border-l-2 border-emerald-500/40 ml-3 space-y-5 pl-6">
      {activities.map((item, idx) => {
        const aqiInfo = item.aqi_at_time != null ? getAQICategory(item.aqi_at_time) : null

        return (
          <li key={`${item.time_slot}-${idx}`} className="relative">
            <span
              className="absolute -left-[33px] top-1 w-4 h-4 rounded-full bg-emerald-600 ring-4 ring-background"
              aria-hidden="true"
            />
            <Card>
              <CardContent className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    <span>{item.time_slot}</span>
                  </div>
                  {aqiInfo && (
                    <Badge className={`${aqiInfo.bgColor} ${aqiInfo.textColor} border-transparent`}>
                      Est. AQI {item.aqi_at_time} · {aqiInfo.category}
                    </Badge>
                  )}
                </div>

                <h3 className="text-base font-bold text-foreground">{item.activity}</h3>

                <div className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <AlertCircle
                    className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-500"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Pollution Context:</strong> {item.pollution_context}
                  </span>
                </div>

                <p className="text-sm text-foreground/90">{item.reason}</p>

                {item.alternative && (
                  <div className="rounded-md bg-muted/60 px-3 py-2 text-xs flex items-start gap-2">
                    <ArrowRightLeft
                      className="w-3.5 h-3.5 mt-0.5 text-teal-600 flex-shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>Indoor / Low-Exposure Alternative:</strong> {item.alternative}
                    </span>
                  </div>
                )}

                <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Expected Benefit:</strong> {item.expected_benefit}
                  </span>
                </div>
              </CardContent>
            </Card>
          </li>
        )
      })}
    </ol>
  )
}
