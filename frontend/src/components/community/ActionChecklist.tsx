import { useState, useEffect } from 'react'
import { CheckSquare, Square, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'

interface ChecklistItem {
  id: string
  text: string
  completed: boolean
}

const DEFAULT_ITEMS: ChecklistItem[] = [
  {
    id: 'c1',
    text: 'Coordinate carpooling with neighbours or colleagues twice a week',
    completed: false,
  },
  { id: 'c2', text: 'Avoid open burning of dry leaves or household waste', completed: false },
  { id: 'c3', text: 'Adopt no-idling policy at school and apartment gates', completed: false },
  {
    id: 'c4',
    text: 'Share daily AirWise AQI updates in your building WhatsApp group',
    completed: false,
  },
]

const STORAGE_KEY = 'airwise_community_checklist'

export default function ActionChecklist() {
  const [items, setItems] = useState<ChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : DEFAULT_ITEMS
    } catch {
      return DEFAULT_ITEMS
    }
  })
  const [newItem, setNewItem] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const completedCount = items.filter((i) => i.completed).length
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0

  const toggleItem = (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, completed: !i.completed } : i)))
  }

  const addItem = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newItem.trim()
    if (!trimmed) return
    setItems((prev) => [...prev, { id: `custom-${Date.now()}`, text: trimmed, completed: false }])
    setNewItem('')
  }

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Your Local Action Checklist</CardTitle>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {completedCount}/{items.length} completed ({pct}%)
          </span>
        </div>
        <Progress value={pct} aria-label="Community checklist completion progress" />
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 bg-card"
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                aria-pressed={item.completed}
              >
                {item.completed ? (
                  <CheckSquare
                    className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`text-sm ${item.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}
                >
                  {item.text}
                </span>
              </button>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label={`Delete action: ${item.text}`}
                className="p-1 text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={addItem} className="flex gap-2">
          <Input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value.slice(0, 160))}
            placeholder="Add a local community action..."
            aria-label="New community action"
          />
          <Button type="submit" size="sm" variant="outline" disabled={!newItem.trim()}>
            <Plus className="w-4 h-4 mr-1" aria-hidden="true" />
            Add
          </Button>
        </form>
        <p className="text-[11px] text-muted-foreground">
          Saved locally in your browser. AirWise AI never fabricates community participation
          metrics.
        </p>
      </CardContent>
    </Card>
  )
}
