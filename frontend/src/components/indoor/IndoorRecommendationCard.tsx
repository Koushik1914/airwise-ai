import { useState } from 'react'
import { ChevronDown, ChevronUp, CheckCircle2, IndianRupee } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { IndoorRecommendation } from '@/types'

interface IndoorRecommendationCardProps {
  item: IndoorRecommendation
}

const PRIORITY_STYLES: Record<string, string> = {
  high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  low: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
}

export default function IndoorRecommendationCard({ item }: IndoorRecommendationCardProps) {
  const [expanded, setExpanded] = useState(true)

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-base text-foreground">{item.title}</h3>
          <Badge
            className={`${PRIORITY_STYLES[item.priority] || ''} border-transparent capitalize`}
          >
            {item.priority} priority
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>

        {item.cost_estimate && (
          <div className="flex items-center gap-1.5 text-xs text-teal-700 dark:text-teal-300 font-medium">
            <IndianRupee className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Estimated cost: {item.cost_estimate}</span>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span>Implementation Steps ({item.implementation_steps.length})</span>
          </button>

          {expanded && (
            <ul className="mt-2.5 space-y-1.5">
              {item.implementation_steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-foreground/90">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
