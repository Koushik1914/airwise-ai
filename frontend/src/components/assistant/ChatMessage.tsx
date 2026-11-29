import { Bot, User } from 'lucide-react'
import type { ChatMessage as ChatMessageType } from '@/types'

interface ChatMessageProps {
  message: ChatMessageType
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user'

  return (
    <div
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
      role="article"
      aria-label={isUser ? 'Your message' : 'AirWise AI response'}
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          isUser
            ? 'bg-emerald-600 text-white'
            : 'bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300'
        }`}
      >
        {isUser ? (
          <User className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Bot className="w-4 h-4" aria-hidden="true" />
        )}
      </div>

      <div
        className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? 'bg-emerald-600 text-white rounded-tr-sm'
            : 'bg-muted text-foreground rounded-tl-sm border border-border'
        }`}
      >
        {message.content}
      </div>
    </div>
  )
}
