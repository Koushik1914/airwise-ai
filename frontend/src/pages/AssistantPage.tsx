import { useState, useRef, useEffect } from 'react'
import { Trash2, AlertCircle, Sparkles, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import ChatMessage from '@/components/assistant/ChatMessage'
import ChatInput from '@/components/assistant/ChatInput'
import { useApp } from '@/contexts/AppContext'
import { useAirQuality } from '@/hooks/useAirQuality'
import { api } from '@/services/api'
import type { ChatMessage as ChatMessageType } from '@/types'

const QUICK_QUESTIONS = [
  'Is it advisable to exercise outdoors this evening?',
  'When should I ventilate my home?',
  'How can I reduce indoor pollution without buying an expensive purifier?',
  'What precautions should elderly family members take?',
  'How can children manage severe winter smog?',
  'What is a sustainable alternative to my daily car commute?',
  'What community-level actions can reduce local emissions?',
]

export default function AssistantPage() {
  const { airQuality, setAirQuality, selectedLocation, userProfile, language } = useApp()
  const activeLoc = selectedLocation || { lat: 28.6139, lon: 77.209, name: 'New Delhi, India' }
  const { data: fetchedAQ } = useAirQuality(
    airQuality ? undefined : activeLoc.lat,
    airQuality ? undefined : activeLoc.lon
  )
  const effectiveAQ = airQuality || fetchedAQ

  useEffect(() => {
    if (!airQuality && fetchedAQ) {
      setAirQuality({ ...fetchedAQ, location_name: activeLoc.name })
    }
  }, [airQuality, fetchedAQ, activeLoc.name, setAirQuality])
  const [messages, setMessages] = useState<ChatMessageType[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am AirWise AI, powered by Google Gemini. I use your local air quality data and household profile to share practical, non-diagnostic guidance on daily routines, indoor air quality, and cleaner transport. What would you like to ask?',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [isFallback, setIsFallback] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim()
    if (!text || loading) return

    const userMsg: ChatMessageType = { role: 'user', content: text }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    if (!textOverride) setInput('')
    setLoading(true)
    setError(null)

    try {
      const res = await api.chat({
        message: text,
        history: messages.slice(-10),
        user_profile: userProfile,
        air_quality: effectiveAQ,
        language,
      })
      setIsFallback(res.is_fallback)
      setMessages([...nextHistory, { role: 'assistant', content: res.response }])
    } catch (e) {
      setError((e as Error).message || 'Could not reach the assistant.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col h-[calc(100vh-4.5rem)]">
      {/* Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline" className="gap-1">
            <MapPin className="w-3 h-3 text-emerald-600" aria-hidden="true" />
            {selectedLocation?.name || 'No location selected'}
          </Badge>
          {airQuality?.overall_aqi != null && (
            <Badge variant="secondary">
              AQI {airQuality.overall_aqi} ({airQuality.overall_category || 'Modeled'})
            </Badge>
          )}
          <Badge variant="outline" className="uppercase">
            Lang: {language}
          </Badge>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setMessages([messages[0]])
            setIsFallback(false)
            setError(null)
          }}
        >
          <Trash2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
          Clear chat
        </Button>
      </div>

      {/* Fallback Banner */}
      {isFallback && (
        <div
          role="status"
          className="mt-3 rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <span>
            Rule-based fallback mode active (Gemini API key unavailable or rate-limited). Guidance is based on verified environmental rules.
          </span>
        </div>
      )}

      {/* Quick Prompt Chips */}
      <div className="py-3 flex gap-2 overflow-x-auto no-scrollbar" aria-label="Suggested questions">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={loading}
            className="flex-shrink-0 inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-border bg-card hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <Sparkles className="w-3 h-3 text-emerald-600" aria-hidden="true" />
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <Card className="flex-1 overflow-hidden flex flex-col">
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, idx) => (
            <ChatMessage key={idx} message={m} />
          ))}
          {loading && (
            <div className="text-xs text-muted-foreground animate-pulse pl-11">
              AirWise AI is analyzing your local air quality and household profile...
            </div>
          )}
          {error && (
            <div role="alert" className="text-xs text-destructive bg-destructive/10 p-3 rounded-lg">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </CardContent>

        <div className="border-t border-border p-3 bg-card">
          <ChatInput value={input} onChange={setInput} onSend={() => sendMessage()} loading={loading} />
        </div>
      </Card>
    </div>
  )
}
