import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ImpactCalculationResult } from '@/types'

interface EmissionComparisonProps {
  result: ImpactCalculationResult
}

export default function EmissionComparison({ result }: EmissionComparisonProps) {
  const data = [
    {
      period: 'Daily (kg)',
      Current: result.current.daily_co2e_kg,
      Alternative: result.alternative.daily_co2e_kg,
    },
    {
      period: 'Monthly (kg)',
      Current: result.current.monthly_co2e_kg,
      Alternative: result.alternative.monthly_co2e_kg,
    },
    {
      period: 'Annual (kg)',
      Current: result.current.annual_co2e_kg,
      Alternative: result.alternative.annual_co2e_kg,
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">CO2e Emissions Comparison (kg CO2e)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className="h-64 w-full"
          role="img"
          aria-label="Bar chart comparing current and alternative transport CO2e emissions"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="period" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                }}
              />
              <Legend />
              <Bar dataKey="Current" fill="#f97316" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Alternative" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Accessible data table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pr-3">Metric</th>
                <th className="py-2 pr-3">Current ({result.current.mode.replace('_', ' ')})</th>
                <th className="py-2 pr-3">
                  Alternative ({result.alternative.mode.replace('_', ' ')})
                </th>
                <th className="py-2">Savings</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border/60">
                <td className="py-2 pr-3 font-medium">Daily</td>
                <td className="py-2 pr-3">{result.current.daily_co2e_kg} kg</td>
                <td className="py-2 pr-3">{result.alternative.daily_co2e_kg} kg</td>
                <td className="py-2 text-emerald-600 font-semibold">
                  {result.daily_savings_kg} kg
                </td>
              </tr>
              <tr className="border-b border-border/60">
                <td className="py-2 pr-3 font-medium">Monthly</td>
                <td className="py-2 pr-3">{result.current.monthly_co2e_kg} kg</td>
                <td className="py-2 pr-3">{result.alternative.monthly_co2e_kg} kg</td>
                <td className="py-2 text-emerald-600 font-semibold">
                  {result.monthly_savings_kg} kg
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-medium">Annual</td>
                <td className="py-2 pr-3">{result.current.annual_co2e_kg} kg</td>
                <td className="py-2 pr-3">{result.alternative.annual_co2e_kg} kg</td>
                <td className="py-2 text-emerald-600 font-semibold">
                  {result.annual_savings_kg} kg
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
