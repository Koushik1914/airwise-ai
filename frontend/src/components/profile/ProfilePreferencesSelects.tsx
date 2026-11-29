import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { BudgetPreference, Language, TransportMode, UserProfile } from '@/types'

interface ProfilePreferencesSelectsProps {
  form: UserProfile
  onUpdate: (updater: (prev: UserProfile) => UserProfile) => void
}

export default function ProfilePreferencesSelects({
  form,
  onUpdate,
}: ProfilePreferencesSelectsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="space-y-1.5">
        <Label>Primary Transport</Label>
        <Select
          value={form.transport_mode}
          onValueChange={(v) =>
            onUpdate((prev) => ({ ...prev, transport_mode: v as TransportMode }))
          }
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
            onUpdate((prev) => ({ ...prev, indoor_cooking: v as 'low' | 'moderate' | 'high' }))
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
            onUpdate((prev) => ({ ...prev, budget_preference: v as BudgetPreference }))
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
          onValueChange={(v) => onUpdate((prev) => ({ ...prev, language: v as Language }))}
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
  )
}
