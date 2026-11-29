import { Send, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface ChatInputProps {
  value: string
  onChange: (val: string) => void
  onSend: () => void
  loading: boolean
  placeholder?: string
}

const MAX_CHARS = 2000

export default function ChatInput({
  value,
  onChange,
  onSend,
  loading,
  placeholder = 'Ask about outdoor exercise, ventilation, family precautions, or emission savings...',
}: ChatInputProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!value.trim() || loading) return
    onSend()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-1.5">
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, MAX_CHARS))}
          placeholder={placeholder}
          disabled={loading}
          aria-label="Ask AirWise AI a question"
          maxLength={MAX_CHARS}
          className="flex-1"
        />
        <Button type="submit" disabled={loading || !value.trim()} aria-label="Send message">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="sr-only sm:not-sr-only sm:ml-2">Send</span>
        </Button>
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground px-1">
        <span>Grounded in your local AQI &amp; household profile</span>
        <span>
          {value.length}/{MAX_CHARS}
        </span>
      </div>
    </form>
  )
}
