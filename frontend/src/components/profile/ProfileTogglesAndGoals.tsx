import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { AgeGroup, UserProfile } from '@/types'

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

const BOOLEAN_PREFERENCES: {
  id: string
  field:
    | 'has_children'
    | 'has_elderly'
    | 'respiratory_sensitivity'
    | 'has_air_purifier'
    | 'outdoor_exercise'
  label: string
}[] = [
  { id: 'has-children', field: 'has_children', label: 'Children in household' },
  { id: 'has-elderly', field: 'has_elderly', label: 'Elderly members in household' },
  {
    id: 'resp-sens',
    field: 'respiratory_sensitivity',
    label: 'Respiratory sensitivity preference',
  },
  { id: 'has-purifier', field: 'has_air_purifier', label: 'HEPA air purifier at home' },
  { id: 'outdoor-ex', field: 'outdoor_exercise', label: 'Regular outdoor exercise' },
]

interface ProfileTogglesAndGoalsProps {
  form: UserProfile
  onUpdate: (updater: (prev: UserProfile) => UserProfile) => void
}

export default function ProfileTogglesAndGoals({ form, onUpdate }: ProfileTogglesAndGoalsProps) {
  const toggleAgeGroup = (group: AgeGroup) => {
    onUpdate((prev) => {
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
    onUpdate((prev) => ({
      ...prev,
      sustainability_goals: prev.sustainability_goals.includes(goal)
        ? prev.sustainability_goals.filter((g) => g !== goal)
        : [...prev.sustainability_goals, goal],
    }))
  }

  return (
    <>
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

      <div className="grid gap-4 sm:grid-cols-2">
        {BOOLEAN_PREFERENCES.map(({ id, field, label }) => (
          <div
            key={id}
            className="flex items-center justify-between rounded-lg border border-border p-3"
          >
            <Label htmlFor={id} className="cursor-pointer">
              {label}
            </Label>
            <Switch
              id={id}
              checked={form[field]}
              onCheckedChange={(v) => onUpdate((prev) => ({ ...prev, [field]: v }))}
            />
          </div>
        ))}
      </div>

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
    </>
  )
}
