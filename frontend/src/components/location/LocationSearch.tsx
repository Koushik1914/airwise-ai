import { useState, useEffect, useRef } from 'react'
import { Search, MapPin, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { api } from '@/services/api'
import type { LocationResult } from '@/types'
import { useApp } from '@/contexts/AppContext'
import { getTranslations } from '@/i18n/translations'

interface LocationSearchProps {
  onSelect: (location: LocationResult) => void
  autoFocus?: boolean
  placeholder?: string
}

const POPULAR_CITIES: LocationResult[] = [
  { place_id: 'delhi', name: 'New Delhi', formatted_address: 'New Delhi, Delhi, India', latitude: 28.6139, longitude: 77.209 },
  { place_id: 'mumbai', name: 'Mumbai', formatted_address: 'Mumbai, Maharashtra, India', latitude: 19.076, longitude: 72.8777 },
  { place_id: 'bengaluru', name: 'Bengaluru', formatted_address: 'Bengaluru, Karnataka, India', latitude: 12.9716, longitude: 77.5946 },
  { place_id: 'hyderabad', name: 'Hyderabad', formatted_address: 'Hyderabad, Telangana, India', latitude: 17.385, longitude: 78.4867 },
  { place_id: 'chennai', name: 'Chennai', formatted_address: 'Chennai, Tamil Nadu, India', latitude: 13.0827, longitude: 80.2707 },
  { place_id: 'kolkata', name: 'Kolkata', formatted_address: 'Kolkata, West Bengal, India', latitude: 22.5726, longitude: 88.3639 },
]

export default function LocationSearch({ onSelect, autoFocus = false, placeholder }: LocationSearchProps) {
  const { language } = useApp()
  const t = getTranslations(language)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<LocationResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults([])
      setError(null)
      return
    }
    const timer = setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await api.searchLocations(trimmed)
        if (data.length > 0) {
          setResults(data)
        } else {
          // Local fallback filter on popular Indian cities if API returns empty
          const localMatches = POPULAR_CITIES.filter((c) =>
            c.formatted_address.toLowerCase().includes(trimmed.toLowerCase())
          )
          setResults(localMatches)
        }
        setOpen(true)
        setActiveIndex(-1)
      } catch {
        const localMatches = POPULAR_CITIES.filter((c) =>
          c.formatted_address.toLowerCase().includes(trimmed.toLowerCase())
        )
        setResults(localMatches)
        if (localMatches.length === 0) {
          setError('Location search unavailable. Select a quick city below.')
        }
        setOpen(true)
      } finally {
        setLoading(false)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [query])

  const displayedResults = query.trim().length >= 2 ? results : POPULAR_CITIES

  const handleSelect = (loc: LocationResult) => {
    onSelect({
      ...loc,
      name: loc.name || loc.formatted_address.split(',')[0],
    })
    setQuery(loc.name || loc.formatted_address.split(',')[0])
    setOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && e.key === 'ArrowDown') {
      setOpen(true)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => Math.min(prev + 1, displayedResults.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter' && activeIndex >= 0 && displayedResults[activeIndex]) {
      e.preventDefault()
      handleSelect(displayedResults[activeIndex])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
        <Input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocus}
          placeholder={placeholder || t.search_placeholder}
          className="pl-9 pr-9"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls="location-search-listbox"
          aria-label="Search city or location"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-emerald-600" aria-label="Searching locations" />
        )}
      </div>

      {open && (
        <ul
          id="location-search-listbox"
          role="listbox"
          aria-label="Location suggestions"
          className="absolute z-50 mt-1 w-full max-h-64 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-lg py-1"
        >
          {query.trim().length < 2 && (
            <li className="px-3 py-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Quick Select Cities
            </li>
          )}
          {error && (
            <li className="px-3 py-2 text-xs text-amber-600 dark:text-amber-400">{error}</li>
          )}
          {displayedResults.length === 0 && !loading ? (
            <li className="px-3 py-3 text-sm text-muted-foreground">No matching locations found.</li>
          ) : (
            displayedResults.map((loc, idx) => (
              <li
                key={loc.place_id || `${loc.latitude}-${loc.longitude}`}
                role="option"
                aria-selected={idx === activeIndex}
                onClick={() => handleSelect(loc)}
                className={`flex items-start gap-2.5 px-3 py-2 cursor-pointer text-sm transition-colors ${
                  idx === activeIndex
                    ? 'bg-accent text-accent-foreground'
                    : 'hover:bg-accent/60'
                }`}
              >
                <MapPin className="w-4 h-4 mt-0.5 text-emerald-600 flex-shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-medium truncate">{loc.name || loc.formatted_address.split(',')[0]}</div>
                  <div className="text-xs text-muted-foreground truncate">{loc.formatted_address}</div>
                </div>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
