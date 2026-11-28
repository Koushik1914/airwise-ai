import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatAQI(aqi: number | null | undefined): string {
  if (aqi == null) return 'N/A'
  return aqi.toString()
}

export function getAQICategory(aqi: number): {
  category: string; color: string; bgColor: string; textColor: string; severity: 'good' | 'moderate' | 'poor' | 'very_poor' | 'severe'
} {
  if (aqi <= 50) return { category: 'Good', color: '#22c55e', bgColor: 'bg-green-100 dark:bg-green-900/20', textColor: 'text-green-700 dark:text-green-400', severity: 'good' }
  if (aqi <= 100) return { category: 'Satisfactory', color: '#84cc16', bgColor: 'bg-lime-100 dark:bg-lime-900/20', textColor: 'text-lime-700 dark:text-lime-400', severity: 'moderate' }
  if (aqi <= 200) return { category: 'Moderate', color: '#eab308', bgColor: 'bg-yellow-100 dark:bg-yellow-900/20', textColor: 'text-yellow-700 dark:text-yellow-400', severity: 'poor' }
  if (aqi <= 300) return { category: 'Poor', color: '#f97316', bgColor: 'bg-orange-100 dark:bg-orange-900/20', textColor: 'text-orange-700 dark:text-orange-400', severity: 'poor' }
  if (aqi <= 400) return { category: 'Very Poor', color: '#ef4444', bgColor: 'bg-red-100 dark:bg-red-900/20', textColor: 'text-red-700 dark:text-red-400', severity: 'very_poor' }
  return { category: 'Severe', color: '#7c3aed', bgColor: 'bg-purple-100 dark:bg-purple-900/20', textColor: 'text-purple-700 dark:text-purple-400', severity: 'severe' }
}

export function debounce<T extends (...args: Parameters<T>) => void>(fn: T, ms: number): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms) }
}
