import { Info, ShieldCheck, Cpu, Database, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            About AirWise AI — Methodology &amp; Data Sources
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            <strong className="text-foreground">AirWise AI</strong> (&ldquo;Breathe Smarter. Live
            Cleaner.&rdquo;) helps urban families and communities navigate severe winter smog and
            urban air pollution using live environmental intelligence, deterministic impact
            calculations, and personalized Google Gemini recommendations.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Environmental Data, Maps &amp; AQI Standards
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Real-time pollutant levels (PM2.5, PM10, NO2, O3, CO, SO2), 24-hour historical trends,
              hourly forecasts, and city search are powered by the{' '}
              <strong>Open-Meteo Air Quality &amp; Geocoding APIs</strong> (Copernicus CAMS
              atmospheric models), with interactive maps rendered using{' '}
              <strong>Leaflet &amp; OpenStreetMap</strong>.
            </p>
            <p>
              AirWise AI reports both <strong>US AQI (EPA)</strong> (
              <code className="text-foreground">us_aqi</code>) and <strong>European AQI</strong> (
              <code className="text-foreground">european_aqi</code>) clearly labeled without mixing
              standards.
            </p>
            <p>
              All gridded atmospheric model outputs are explicitly labeled as{' '}
              <strong>modeled estimates</strong>, not direct physical monitoring-station
              measurements.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Google Gemini Runtime vs Development
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
            <p>
              At runtime, AirWise AI uses the official <strong>Google GenAI Python SDK</strong> (
              <code className="text-foreground">google-genai</code>) with{' '}
              <strong>Gemini 3.1 Flash-Lite</strong> exclusively for context-grounded chat, daily
              routine generation, indoor tips, community plans, impact explanations, and
              multilingual output (English, Hindi, Telugu, Tamil).
            </p>
            <p>
              Numerical CO2e values are always computed deterministically in Python using{' '}
              <strong>UK DEFRA 2024</strong>, <strong>UITP 2023</strong>, <strong>IPCC AR6</strong>,
              and <strong>USDA</strong> emission/sequestration factors—Gemini never invents
              pollutant readings or emission factors.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            Limitations &amp; Safety Disclaimers
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0"
              aria-hidden="true"
            />
            <p>
              AirWise AI is an informational decision-support tool and does <strong>not</strong>{' '}
              provide medical diagnoses or guarantee that any outdoor period is completely safe.
              Consult a qualified clinician for respiratory or cardiovascular conditions.
            </p>
          </div>
          <p>
            Outdoor AQI estimates do not measure actual indoor air quality. Carbon dioxide
            equivalent (CO2e) savings represent operational tailpipe/grid estimates per passenger-km
            and do not equate directly to immediate local AQI changes.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
