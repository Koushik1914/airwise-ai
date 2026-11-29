import React, { useState, useEffect, useCallback } from 'react'
import type { UserProfile, AirQualityData, Language } from '../types'
import { AppContext, type SelectedLocation } from './appContextStore'

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userProfile, setUserProfileState] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('airwise_profile')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const [selectedLocation, setSelectedLocationState] = useState<SelectedLocation | null>(() => {
    try {
      const saved = localStorage.getItem('airwise_location')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null)

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('airwise_theme')
      if (saved === 'dark' || saved === 'light') return saved
    } catch {}
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('airwise_language')
      if (saved === 'en' || saved === 'hi' || saved === 'te' || saved === 'ta')
        return saved as Language
    } catch {}
    return 'en'
  })

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('airwise_theme', theme)
  }, [theme])

  const setUserProfile = useCallback((profile: UserProfile | null) => {
    setUserProfileState(profile)
    if (profile) {
      localStorage.setItem('airwise_profile', JSON.stringify(profile))
    } else {
      localStorage.removeItem('airwise_profile')
    }
  }, [])

  const setSelectedLocation = useCallback((loc: SelectedLocation | null) => {
    setSelectedLocationState(loc)
    if (loc) {
      localStorage.setItem('airwise_location', JSON.stringify(loc))
    } else {
      localStorage.removeItem('airwise_location')
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  }, [])

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang)
    localStorage.setItem('airwise_language', lang)
  }, [])

  return (
    <AppContext.Provider
      value={{
        userProfile,
        setUserProfile,
        selectedLocation,
        setSelectedLocation,
        airQuality,
        setAirQuality,
        theme,
        toggleTheme,
        language,
        setLanguage,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
