import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { findAQILevel, type AQISeverity } from './aqi'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatAQI(aqi: number | null | undefined): string {
  if (aqi == null) return 'N/A'
  return aqi.toString()
}

/** Standard US EPA AQI categorization (0-500+) matching Open-Meteo `us_aqi`. */
export function getAQICategory(aqi: number): {
  category: string
  color: string
  bgColor: string
  textColor: string
  severity: AQISeverity
} {
  const { category, color, bgColor, textColor, severity } = findAQILevel(aqi)
  return { category, color, bgColor, textColor, severity }
}

export function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}
