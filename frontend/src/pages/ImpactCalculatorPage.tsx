import { useState } from 'react'
import { Calculator, TreeDeciduous, Sparkles, Info, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import TransportSelector from '@/components/impact/TransportSelector'
import EmissionComparison from '@/components/impact/EmissionComparison'
import { useApp } from '@/hooks/useApp'
import { api } from '@/services/api'
import { toUserErrorMessage } from '@/services/errors'
import type { ImpactCalculationResult, TransportMode } from '@/types'

export default function ImpactCalculatorPage() {
  const { userProfile, language } = useApp()
  const [currentMode, setCurrentMode] = useState<TransportMode>(
    userProfile?.transport_mode || 'petrol_car'
  )
  const [alternativeMode, setAlternativeMode] = useState<TransportMode>('metro')
  const [dailyDistance, setDailyDistance] = useState<number>(userProfile?.commute_distance_km || 15)
  const [travelDays, setTravelDays] = useState<number>(22)
  const [occupancy, setOccupancy] = useState<number>(1)
  const [result, setResult] = useState<ImpactCalculationResult | null>(null)
  const [explanation, setExplanation] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const distanceInvalid =
    !Number.isFinite(dailyDistance) || dailyDistance <= 0 || dailyDistance > 500
  const daysInvalid = !Number.isFinite(travelDays) || travelDays < 1 || travelDays > 31
  const occupancyInvalid = !Number.isFinite(occupancy) || occupancy < 1 || occupancy > 8
  const hasValidationError = distanceInvalid || daysInvalid || occupancyInvalid

  const runCalculation = async (overrides?: {
    current?: TransportMode
    alt?: TransportMode
    dist?: number
    occ?: number
  }) => {
    const distToUse = overrides?.dist ?? dailyDistance
    const occToUse = overrides?.occ ?? occupancy
    if (
      distToUse <= 0 ||
      distToUse > 500 ||
      travelDays < 1 ||
      travelDays > 31 ||
      occToUse < 1 ||
      occToUse > 8
    ) {
      setError('Please enter valid commute parameters within the shown ranges.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await api.calculateImpact({
        calculation: {
          current_mode: overrides?.current ?? currentMode,
          alternative_mode: overrides?.alt ?? alternativeMode,
          daily_distance_km: distToUse,
          travel_days_per_month: travelDays,
          vehicle_occupancy: occToUse,
        },
        language,
      })
      setResult(res.result)
      setExplanation(res.explanation)
    } catch (e) {
      setError(toUserErrorMessage(e, 'Calculation failed.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            Sustainable Transport &amp; CO2e Impact Calculator
          </CardTitle>
          <CardDescription>
            Deterministic operational emission calculations using DEFRA 2024, UITP 2023 &amp; IPCC
            AR6 benchmarks, explained in plain language by Gemini.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* What-If Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">What-if presets:</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setCurrentMode('petrol_car')
                setAlternativeMode('metro')
                setOccupancy(1)
                runCalculation({ current: 'petrol_car', alt: 'metro', occ: 1 })
              }}
            >
              Petrol Car → Metro
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setCurrentMode('petrol_car')
                setAlternativeMode('carpooling')
                setOccupancy(3)
                runCalculation({ current: 'petrol_car', alt: 'carpooling', occ: 3 })
              }}
            >
              Solo Car → 3-Person Carpool
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setCurrentMode('motorcycle')
                setAlternativeMode('cycling')
                setOccupancy(1)
                runCalculation({ current: 'motorcycle', alt: 'cycling', occ: 1 })
              }}
            >
              Motorcycle → Cycling
            </Button>
          </div>

          <TransportSelector
            label="Current Commute Mode"
            value={currentMode}
            onChange={setCurrentMode}
            idPrefix="current"
          />

          <TransportSelector
            label="Sustainable Alternative Mode"
            value={alternativeMode}
            onChange={setAlternativeMode}
            idPrefix="alt"
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="daily-dist">Daily Distance (km, round-trip)</Label>
              <Input
                id="daily-dist"
                type="number"
                min={1}
                max={500}
                step={0.5}
                value={dailyDistance}
                aria-invalid={distanceInvalid}
                aria-describedby="daily-dist-hint"
                onChange={(e) => setDailyDistance(Number(e.target.value))}
              />
              <p
                id="daily-dist-hint"
                className={`text-xs ${distanceInvalid ? 'text-destructive font-medium' : 'text-muted-foreground'}`}
              >
                {distanceInvalid ? 'Must be between 0.1 and 500 km.' : 'Valid range: 1–500 km/day'}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="travel-days">Travel Days / Month</Label>
              <Input
                id="travel-days"
                type="number"
                min={1}
                max={31}
                value={travelDays}
                aria-invalid={daysInvalid}
                aria-describedby="travel-days-hint"
                onChange={(e) => setTravelDays(Number(e.target.value))}
              />
              <p
                id="travel-days-hint"
                className={`text-xs ${daysInvalid ? 'text-destructive font-medium' : 'text-muted-foreground'}`}
              >
                {daysInvalid ? 'Must be between 1 and 31 days.' : 'Valid range: 1–31 days/month'}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="occupancy">Vehicle Occupancy (persons)</Label>
              <Input
                id="occupancy"
                type="number"
                min={1}
                max={8}
                value={occupancy}
                aria-invalid={occupancyInvalid}
                aria-describedby="occupancy-hint"
                onChange={(e) => setOccupancy(Number(e.target.value))}
              />
              <p
                id="occupancy-hint"
                className={`text-xs ${occupancyInvalid ? 'text-destructive font-medium' : 'text-muted-foreground'}`}
              >
                {occupancyInvalid ? 'Must be between 1 and 8 persons.' : 'Valid range: 1–8 persons'}
              </p>
            </div>
          </div>

          <Button
            onClick={() => runCalculation()}
            disabled={loading || hasValidationError}
            size="lg"
          >
            {loading ? 'Calculating...' : 'Calculate Environmental Impact'}
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="p-4 rounded-lg border border-destructive/50 bg-destructive/10 text-sm text-destructive flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div
          className="space-y-6"
          aria-live="polite"
          aria-label="Environmental impact calculation results"
        >
          {/* KPI Summary Cards */}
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

          {/* Chart & Table */}
          <EmissionComparison result={result} />

          {/* Gemini Explanation */}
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

          {/* Methodology & Assumptions */}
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
                <strong>Important Note:</strong> {result.disclaimer} Reducing CO2e lowers greenhouse
                gas emissions and tailpipe exhaust over time, but individual commute switches do not
                directly translate to an immediate equivalent drop in citywide AQI.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
