import { createContext } from 'react'
import type { AirQualityData, Language, UserProfile } from '../types'

export interface SelectedLocation {
  lat: number
  lon: number
  name: string
}

export interface AppContextValue {
  userProfile: UserProfile | null
  setUserProfile: (profile: UserProfile | null) => void
  selectedLocation: SelectedLocation | null
  setSelectedLocation: (loc: SelectedLocation | null) => void
  airQuality: AirQualityData | null
  setAirQuality: (data: AirQualityData | null) => void
  theme: 'light' | 'dark'
  toggleTheme: () => void
  language: Language
  setLanguage: (lang: Language) => void
}

export const AppContext = createContext<AppContextValue | null>(null)
