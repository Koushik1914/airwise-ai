import { useState } from 'react'
import { User, Save, Trash2, CheckCircle2, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApp } from '@/hooks/useApp'
import type { AgeGroup, BudgetPreference, Language, TransportMode, UserProfile } from '@/types'

const AGE_GROUPS: { value: AgeGroup; label: string }[] = [
  { value: 'infant', label: 'Infants (0–2)' },
  { value: 'child', label: 'Children (3–17)' },
  { value: 'adult', label: 'Adults (18–59)' },
  { value: 'elderly', label: 'Elderly (60+)' },
]

const SUSTAINABILITY_GOALS = [
  'Reduce outdoor smog exposure',
  'Cut daily commute CO2e',
  'Lower indoor PM2.5 naturally',
  'Organize neighbourhood carpooling',
]

export default function ProfilePage() {
  const { userProfile, setUserProfile, selectedLocation, language, setLanguage } = useApp()
  const [savedBanner, setSavedBanner] = useState(false)

  const [form, setForm] = useState<UserProfile>(
    userProfile || {
      city: selectedLocation?.name || 'New Delhi',
      household_size: 4,
      age_groups: ['adult'],
      has_children: false,
      has_elderly: false,
      respiratory_sensitivity: false,
      work_start_hour: 9,
      work_end_hour: 18,
      commute_distance_km: 12,
      transport_mode: 'petrol_car',
      outdoor_exercise: true,
      indoor_cooking: 'moderate',
      has_air_purifier: false,
      budget_preference: 'medium',
      sustainability_goals: ['Reduce outdoor smog exposure'],
      language,
    }
  )

  const toggleAgeGroup = (group: AgeGroup) => {
    setForm((prev) => {
      const exists = prev.age_groups.includes(group)
      const next = exists ? prev.age_groups.filter((g) => g !== group) : [...prev.age_groups, group]
      return {
        ...prev,
        age_groups: next,
        has_children: next.includes('child') || next.includes('infant') || prev.has_children,
        has_elderly: next.includes('elderly') || prev.has_elderly,
      }
    })
  }

  const toggleGoal = (goal: string) => {
    setForm((prev) => ({
      ...prev,
      sustainability_goals: prev.sustainability_goals.includes(goal)
        ? prev.sustainability_goals.filter((g) => g !== goal)
        : [...prev.sustainability_goals, goal],
    }))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setUserProfile(form)
    setLanguage(form.language)
    setSavedBanner(true)
    setTimeout(() => setSavedBanner(false), 4000)
  }

  const handleDelete = () => {
    setUserProfile(null)
    setSavedBanner(false)
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            Family &amp; Lifestyle Preferences
          </CardTitle>
          <CardDescription>
            Customize your household context so Gemini tailors schedules, indoor hacks, and commute
            options. All optional fields can be skipped.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-city">City / Neighbourhood</Label>
                <Input
                  id="profile-city"
                  value={form.city}
                  maxLength={100}
                  required
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="household-size">Household Size</Label>
                <Input
                  id="household-size"
                  type="number"
                  min={1}
                  max={20}
                  value={form.household_size}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      household_size: Math.min(20, Math.max(1, Number(e.target.value))),
                    })
                  }
                />
              </div>
            </div>

            {/* Age Groups */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Household Age Groups (Optional)
              </legend>
              <div className="flex flex-wrap gap-2">
                {AGE_GROUPS.map((ag) => {
                  const active = form.age_groups.includes(ag.value)
                  return (
                    <button
                      key={ag.value}
                      type="button"
                      onClick={() => toggleAgeGroup(ag.value)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-card text-muted-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {ag.label}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {/* Sensitivity toggles */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="has-children" className="cursor-pointer">
                  Children in household
                </Label>
                <Switch
                  id="has-children"
                  checked={form.has_children}
                  onCheckedChange={(v) => setForm({ ...form, has_children: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="has-elderly" className="cursor-pointer">
                  Elderly members in household
                </Label>
                <Switch
                  id="has-elderly"
                  checked={form.has_elderly}
                  onCheckedChange={(v) => setForm({ ...form, has_elderly: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="resp-sens" className="cursor-pointer">
                  Respiratory sensitivity preference
                </Label>
                <Switch
                  id="resp-sens"
                  checked={form.respiratory_sensitivity}
                  onCheckedChange={(v) => setForm({ ...form, respiratory_sensitivity: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="has-purifier" className="cursor-pointer">
                  HEPA air purifier at home
                </Label>
                <Switch
                  id="has-purifier"
                  checked={form.has_air_purifier}
                  onCheckedChange={(v) => setForm({ ...form, has_air_purifier: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="outdoor-ex" className="cursor-pointer">
                  Regular outdoor exercise
                </Label>
                <Switch
                  id="outdoor-ex"
                  checked={form.outdoor_exercise}
                  onCheckedChange={(v) => setForm({ ...form, outdoor_exercise: v })}
                />
              </div>
            </div>

            {/* Commute & Work Timings */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="work-start">Work/School Start (Hour 0–23)</Label>
                <Input
                  id="work-start"
                  type="number"
                  min={0}
                  max={23}
                  value={form.work_start_hour ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      work_start_hour: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="work-end">Work/School End (Hour 0–23)</Label>
                <Input
                  id="work-end"
                  type="number"
                  min={0}
                  max={23}
                  value={form.work_end_hour ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      work_end_hour: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="commute-dist">Daily Commute (km)</Label>
                <Input
                  id="commute-dist"
                  type="number"
                  min={0}
                  max={200}
                  value={form.commute_distance_km ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      commute_distance_km: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </div>
            </div>

            {/* Selects */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Primary Transport</Label>
                <Select
                  value={form.transport_mode}
                  onValueChange={(v) => setForm({ ...form, transport_mode: v as TransportMode })}
                >
                  <SelectTrigger aria-label="Primary transport mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="petrol_car">Petrol Car</SelectItem>
                    <SelectItem value="diesel_car">Diesel Car</SelectItem>
                    <SelectItem value="motorcycle">Motorcycle</SelectItem>
                    <SelectItem value="electric_vehicle">Electric Vehicle</SelectItem>
                    <SelectItem value="carpooling">Carpooling</SelectItem>
                    <SelectItem value="bus">Bus</SelectItem>
                    <SelectItem value="metro">Metro</SelectItem>
                    <SelectItem value="train">Train</SelectItem>
                    <SelectItem value="cycling">Cycling</SelectItem>
                    <SelectItem value="walking">Walking</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Indoor Cooking Frequency</Label>
                <Select
                  value={form.indoor_cooking}
                  onValueChange={(v) =>
                    setForm({ ...form, indoor_cooking: v as 'low' | 'moderate' | 'high' })
                  }
                >
                  <SelectTrigger aria-label="Indoor cooking frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Budget Tier</Label>
                <Select
                  value={form.budget_preference}
                  onValueChange={(v) =>
                    setForm({ ...form, budget_preference: v as BudgetPreference })
                  }
                >
                  <SelectTrigger aria-label="Budget preference">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low / Zero-Cost First</SelectItem>
                    <SelectItem value="medium">Moderate</SelectItem>
                    <SelectItem value="high">Flexible / Equipment</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Preferred Language</Label>
                <Select
                  value={form.language}
                  onValueChange={(v) => setForm({ ...form, language: v as Language })}
                >
                  <SelectTrigger aria-label="Preferred language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="hi">Hindi (हिन्दी)</SelectItem>
                    <SelectItem value="te">Telugu (తెలుగు)</SelectItem>
                    <SelectItem value="ta">Tamil (தமிழ்)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Sustainability goals */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Sustainability Goals (Optional)
              </legend>
              <div className="flex flex-wrap gap-2">
                {SUSTAINABILITY_GOALS.map((goal) => {
                  const active = form.sustainability_goals.includes(goal)
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-card text-muted-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {goal}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {savedBanner && (
              <div
                role="status"
                className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/40 p-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Profile saved locally in your browser.</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button type="submit">
                <Save className="w-4 h-4 mr-2" aria-hidden="true" />
                Save Preferences
              </Button>
              {userProfile && (
                <Button type="button" variant="destructive" onClick={handleDelete}>
                  <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                  Delete Local Profile
                </Button>
              )}
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-border flex items-start gap-2 text-xs text-muted-foreground">
            <Shield className="w-4 h-4 mt-0.5 text-emerald-600 flex-shrink-0" aria-hidden="true" />
            <span>
              Privacy-first design: your preferences are stored only in your browser&apos;s local
              storage, not in an external database, and no personal medical records are collected.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
