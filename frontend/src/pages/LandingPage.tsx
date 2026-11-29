import { Link, useNavigate } from 'react-router-dom'
import {
  Leaf,
  Wind,
  Bot,
  Calendar,
  Calculator,
  Map,
  Users,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import LocationSearch from '@/components/location/LocationSearch'
import { useApp } from '@/hooks/useApp'
import { getTranslations } from '@/i18n/translations'

const FEATURES = [
  {
    to: '/dashboard',
    icon: Wind,
    title: 'Real-Time AQI Intelligence',
    desc: 'Live US AQI & European AQI metrics, pollutant breakdowns (PM2.5, PM10, NO2, O3, CO, SO2), 24h history, and hourly forecasts.',
  },
  {
    to: '/assistant',
    icon: Bot,
    title: 'Gemini AI Advisor',
    desc: 'Context-aware answers grounded in your city’s live air quality and your household’s age groups and sensitivities.',
  },
  {
    to: '/routine',
    icon: Calendar,
    title: 'Smart Daily Routine',
    desc: 'Identify relatively lower-pollution windows for commutes, errands, ventilation, and safe indoor alternatives.',
  },
  {
    to: '/indoor',
    icon: ShieldCheck,
    title: 'Indoor Air Quality Hacks',
    desc: 'No-cost, low-cost, and HEPA equipment strategies tailored to cooking habits, budgets, children, and elderly care.',
  },
  {
    to: '/calculator',
    icon: Calculator,
    title: 'CO2e Impact Calculator',
    desc: 'Deterministic transport emission comparisons backed by DEFRA 2024 & UITP benchmarks, explained clearly by Gemini.',
  },
  {
    to: '/map',
    icon: Map,
    title: 'Interactive Pollution Map',
    desc: 'Leaflet + OpenStreetMap visualization with live AQI markers, severity radius, and accessible text summaries.',
  },
]

const AQI_SCALE = [
  {
    range: '0 – 50',
    label: 'Good',
    color: 'bg-green-500',
    note: 'Minimal or no air pollution risk',
  },
  {
    range: '51 – 100',
    label: 'Moderate',
    color: 'bg-yellow-500',
    note: 'Acceptable; unusually sensitive individuals should monitor',
  },
  {
    range: '101 – 150',
    label: 'Unhealthy for Sensitive Groups',
    color: 'bg-orange-500',
    note: 'Children, elderly & respiratory conditions may feel effects',
  },
  {
    range: '151 – 200',
    label: 'Unhealthy',
    color: 'bg-red-500',
    note: 'Everyone may begin to experience health effects',
  },
  {
    range: '201 – 300',
    label: 'Very Unhealthy',
    color: 'bg-purple-600',
    note: 'Health alert: increased risk of respiratory effects',
  },
  {
    range: '301 – 500+',
    label: 'Hazardous',
    color: 'bg-rose-900',
    note: 'Emergency conditions; avoid outdoor exertion',
  },
]

export default function LandingPage() {
  const { setSelectedLocation, setAirQuality, language } = useApp()
  const t = getTranslations(language)
  const navigate = useNavigate()

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      <section className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-background dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-background p-6 sm:p-10">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Powered by Google Gemini &amp; Open-Meteo Environmental Intelligence</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            AirWise AI — <span className="text-emerald-600 dark:text-emerald-400">{t.tagline}</span>
          </h2>

          <p className="text-base text-muted-foreground leading-relaxed">
            Navigate severe winter smog and urban air pollution with real-time environmental
            intelligence, personalized family routines, low-cost indoor air strategies, and
            transparent emission savings.
          </p>

          <div className="max-w-md pt-1">
            <LocationSearch
              onSelect={(loc) => {
                setSelectedLocation({
                  lat: loc.latitude,
                  lon: loc.longitude,
                  name: loc.name || loc.formatted_address,
                })
                setAirQuality(null)
                navigate('/dashboard')
              }}
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild size="lg">
              <Link to="/dashboard">
                {t.hero_cta_dashboard}
                <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/assistant">
                <Bot className="w-4 h-4 mr-2" aria-hidden="true" />
                {t.hero_cta_assistant}
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link to="/profile">
                <Users className="w-4 h-4 mr-2" aria-hidden="true" />
                Personalize Family Profile
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="features-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3
            id="features-heading"
            className="text-xl font-bold text-foreground flex items-center gap-2"
          >
            <Leaf className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            Complete Urban Air Quality Toolkit
          </h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ to, icon: Icon, title, desc }) => (
            <Link key={to} to={to} className="group block focus:outline-none">
              <Card className="h-full transition-all group-hover:border-emerald-500/60 group-hover:shadow-md">
                <CardHeader className="pb-2">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-2">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="scale-heading" className="space-y-4">
        <h3 id="scale-heading" className="text-lg font-bold text-foreground">
          US EPA Air Quality Index (AQI) Severity Guide
        </h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {AQI_SCALE.map((band) => (
            <div
              key={band.range}
              className="flex items-start gap-3 rounded-lg border border-border bg-card p-3"
            >
              <span
                className={`w-3.5 h-3.5 rounded-full mt-1 flex-shrink-0 ${band.color}`}
                aria-hidden="true"
              />
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {band.label}{' '}
                  <span className="text-xs font-normal text-muted-foreground">({band.range})</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{band.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
