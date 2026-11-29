import { Car, Bike, Bus, TrainFront, Footprints, Zap, Users } from 'lucide-react'
import type { TransportMode } from '@/types'

interface TransportSelectorProps {
  value: TransportMode
  onChange: (mode: TransportMode) => void
  label: string
  idPrefix?: string
}

const TRANSPORT_OPTIONS: { value: TransportMode; label: string; icon: typeof Car }[] = [
  { value: 'petrol_car', label: 'Petrol Car', icon: Car },
  { value: 'diesel_car', label: 'Diesel Car', icon: Car },
  { value: 'motorcycle', label: 'Motorcycle', icon: Bike },
  { value: 'electric_vehicle', label: 'Electric Vehicle', icon: Zap },
  { value: 'carpooling', label: 'Carpooling', icon: Users },
  { value: 'bus', label: 'Bus', icon: Bus },
  { value: 'metro', label: 'Metro', icon: TrainFront },
  { value: 'train', label: 'Train', icon: TrainFront },
  { value: 'cycling', label: 'Cycling', icon: Bike },
  { value: 'walking', label: 'Walking', icon: Footprints },
]

export default function TransportSelector({
  value,
  onChange,
  label,
  idPrefix = 'transport',
}: TransportSelectorProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {TRANSPORT_OPTIONS.map((opt) => {
          const Icon = opt.icon
          const selected = value === opt.value
          return (
            <button
              key={`${idPrefix}-${opt.value}`}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={selected}
              className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-colors ${
                selected
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600'
                  : 'border-border bg-card hover:bg-muted/60 text-muted-foreground'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-center leading-tight">{opt.label}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
