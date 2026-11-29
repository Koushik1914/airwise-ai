import { TreeDeciduous, Sparkles, Info } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import EmissionComparison from '@/components/impact/EmissionComparison'
import type { ImpactCalculationResult } from '@/types'

interface ImpactResultsPanelProps {
  result: ImpactCalculationResult
  explanation: string
}

export default function ImpactResultsPanel({ result, explanation }: ImpactResultsPanelProps) {
  return (
    <div
      className="space-y-6"
      aria-live="polite"
      aria-label="Environmental impact calculation results"
    >
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Annual CO2e Saved</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {result.annual_savings_kg} kg
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Monthly CO2e Saved</p>
            <p className="text-2xl font-extrabold text-foreground mt-1">
              {result.monthly_savings_kg} kg
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Emission Reduction</p>
            <p className="text-2xl font-extrabold text-teal-600 mt-1">
              {result.percentage_reduction}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Tree Absorption Equiv.</p>
              <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                {result.equivalent_trees} trees/yr
              </p>
            </div>
            <TreeDeciduous className="w-8 h-8 text-emerald-600/70" aria-hidden="true" />
          </CardContent>
        </Card>
      </div>

      <EmissionComparison result={result} />

      {explanation && (
        <Card className="border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Gemini Impact Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
            {explanation}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Info className="w-4 h-4 text-teal-600" aria-hidden="true" />
            Methodology, Units &amp; Transparency
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-muted-foreground">
          <p>{result.methodology}</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">Current: {result.current.source}</Badge>
            <Badge variant="outline">Alternative: {result.alternative.source}</Badge>
          </div>
          <ul className="list-disc pl-5 space-y-1">
            {result.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
          <p className="p-3 rounded bg-muted text-foreground/80">
            <strong>Important Note:</strong> {result.disclaimer} Reducing CO2e lowers greenhouse gas
            emissions and tailpipe exhaust over time, but individual commute switches do not
            directly translate to an immediate equivalent drop in citywide AQI.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
