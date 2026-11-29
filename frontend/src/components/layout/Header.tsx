import { useEffect, useState } from 'react'
import { Menu, X, MapPin, Moon, Sun } from 'lucide-react'
import { useApp } from '@/hooks/useApp'
import { Badge } from '@/components/ui/badge'
import { getAQICategory } from '@/lib/utils'
import LocationSearch from '@/components/location/LocationSearch'

interface HeaderProps {
  pageTitle: string
  onMobileMenuToggle: () => void
  mobileMenuOpen: boolean
}

export default function Header({ pageTitle, onMobileMenuToggle, mobileMenuOpen }: HeaderProps) {
  const { airQuality, selectedLocation, setSelectedLocation, setAirQuality, theme, toggleTheme } =
    useApp()
  const [showSearch, setShowSearch] = useState(false)

  const aqi = airQuality?.overall_aqi
  const aqiInfo = aqi != null ? getAQICategory(aqi) : null

  useEffect(() => {
    if (!showSearch) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSearch(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showSearch])

  return (
    <header className="bg-white dark:bg-gray-900 border-b border-border px-4 py-3 flex items-center gap-3 sticky top-0 z-30">
      {/* Mobile menu button */}
      <button
        className="md:hidden p-2 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        onClick={onMobileMenuToggle}
        aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={mobileMenuOpen}
      >
        {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Page title */}
      <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex-1 min-w-0 truncate">
        {pageTitle}
      </h1>

      {/* Location */}
      <div className="hidden sm:flex items-center gap-2">
        {selectedLocation ? (
          <button
            onClick={() => setShowSearch((s) => !s)}
            className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            aria-label="Change location"
            aria-expanded={showSearch}
          >
            <MapPin className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span className="max-w-[150px] truncate">{selectedLocation.name}</span>
          </button>
        ) : (
          <button
            onClick={() => setShowSearch((s) => !s)}
            className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400 hover:underline"
            aria-expanded={showSearch}
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            Set location
          </button>
        )}

        {aqiInfo && (
          <Badge
            aria-label={`AQI: ${aqi} - ${aqiInfo.category}`}
            style={{ backgroundColor: aqiInfo.color, color: 'white' }}
            className="border-transparent text-white"
          >
            AQI {aqi} · {aqiInfo.category}
          </Badge>
        )}
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        className="p-2 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      >
        {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      </button>

      {/* Location search dropdown */}
      {showSearch && (
        <div className="absolute top-full right-4 mt-1 w-80 z-50 bg-white dark:bg-gray-900 border border-border rounded-lg shadow-lg p-3">
          <LocationSearch
            onSelect={(loc) => {
              setSelectedLocation({
                lat: loc.latitude,
                lon: loc.longitude,
                name: loc.name || loc.formatted_address,
              })
              setAirQuality(null)
              setShowSearch(false)
            }}
            autoFocus
          />
        </div>
      )}
    </header>
  )
}
