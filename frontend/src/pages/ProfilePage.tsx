import { useEffect, useRef, useState } from 'react'
import { User, Save, Trash2, CheckCircle2, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import ProfileTogglesAndGoals from '@/components/profile/ProfileTogglesAndGoals'
import ProfilePreferencesSelects from '@/components/profile/ProfilePreferencesSelects'
import { useApp } from '@/hooks/useApp'
import { DEFAULT_USER_PROFILE } from '@/lib/constants'
import type { UserProfile } from '@/types'

export default function ProfilePage() {
  const { userProfile, setUserProfile, selectedLocation, language, setLanguage } = useApp()
  const [savedBanner, setSavedBanner] = useState(false)
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [form, setForm] = useState<UserProfile>(
    userProfile || {
      ...DEFAULT_USER_PROFILE,
      city: selectedLocation?.name || DEFAULT_USER_PROFILE.city,
      sustainability_goals: ['Reduce outdoor smog exposure'],
      language,
    }
  )

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current)
    }
  }, [])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setUserProfile(form)
    setLanguage(form.language)
    setSavedBanner(true)
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current)
    bannerTimerRef.current = setTimeout(() => setSavedBanner(false), 4000)
  }

  const handleDelete = () => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current)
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
                      household_size: Math.min(20, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                />
              </div>
            </div>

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
                      work_start_hour: e.target.value !== '' ? Number(e.target.value) : undefined,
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
                      work_end_hour: e.target.value !== '' ? Number(e.target.value) : undefined,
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
                      commute_distance_km:
                        e.target.value !== '' ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </div>
            </div>

            <ProfilePreferencesSelects form={form} onUpdate={setForm} />
            <ProfileTogglesAndGoals form={form} onUpdate={setForm} />

            {savedBanner && (
              <div
                role="status"
                aria-live="polite"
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
