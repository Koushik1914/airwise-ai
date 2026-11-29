export type AQISeverity =
  'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous'

export interface AQILevelSpec {
  max: number
  range: string
  category: string
  note: string
  color: string
  swatchClass: string
  bgColor: string
  textColor: string
  severity: AQISeverity
}

/**
 * Standard US EPA AQI categorization (0-500+) aligned with Open-Meteo `us_aqi`
 * and backend `US_AQI_BANDS`. Single source of truth for badges, charts, and legends.
 */
export const AQI_LEVELS: readonly AQILevelSpec[] = [
  {
    max: 50,
    range: '0 – 50',
    category: 'Good',
    note: 'Minimal or no air pollution risk',
    color: '#22c55e',
    swatchClass: 'bg-green-500',
    bgColor: 'bg-green-100 dark:bg-green-900/20',
    textColor: 'text-green-700 dark:text-green-400',
    severity: 'good',
  },
  {
    max: 100,
    range: '51 – 100',
    category: 'Moderate',
    note: 'Acceptable; unusually sensitive individuals should monitor',
    color: '#eab308',
    swatchClass: 'bg-yellow-500',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/20',
    textColor: 'text-yellow-700 dark:text-yellow-400',
    severity: 'moderate',
  },
  {
    max: 150,
    range: '101 – 150',
    category: 'Unhealthy for Sensitive Groups',
    note: 'Children, elderly & respiratory conditions may feel effects',
    color: '#f97316',
    swatchClass: 'bg-orange-500',
    bgColor: 'bg-orange-100 dark:bg-orange-900/20',
    textColor: 'text-orange-700 dark:text-orange-400',
    severity: 'sensitive',
  },
  {
    max: 200,
    range: '151 – 200',
    category: 'Unhealthy',
    note: 'Everyone may begin to experience health effects',
    color: '#ef4444',
    swatchClass: 'bg-red-500',
    bgColor: 'bg-red-100 dark:bg-red-900/20',
    textColor: 'text-red-700 dark:text-red-400',
    severity: 'unhealthy',
  },
  {
    max: 300,
    range: '201 – 300',
    category: 'Very Unhealthy',
    note: 'Health alert: increased risk of respiratory effects',
    color: '#9333ea',
    swatchClass: 'bg-purple-600',
    bgColor: 'bg-purple-100 dark:bg-purple-900/20',
    textColor: 'text-purple-700 dark:text-purple-400',
    severity: 'very_unhealthy',
  },
  {
    max: Number.POSITIVE_INFINITY,
    range: '301 – 500+',
    category: 'Hazardous',
    note: 'Emergency conditions; avoid outdoor exertion',
    color: '#7f1d1d',
    swatchClass: 'bg-rose-900',
    bgColor: 'bg-rose-100 dark:bg-rose-950/40',
    textColor: 'text-rose-800 dark:text-rose-300',
    severity: 'hazardous',
  },
] as const

export function findAQILevel(aqi: number): AQILevelSpec {
  return AQI_LEVELS.find((level) => aqi <= level.max) ?? AQI_LEVELS[AQI_LEVELS.length - 1]
}
