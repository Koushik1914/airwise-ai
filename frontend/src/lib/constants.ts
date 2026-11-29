import type { AirQualityIndex, LocationResult, UserProfile } from '@/types'

export const DEFAULT_LOCATION = {
  lat: 28.6139,
  lon: 77.209,
  name: 'New Delhi, India',
} as const

export const DEFAULT_USER_PROFILE: UserProfile = {
  city: 'New Delhi',
  household_size: 4,
  age_groups: ['adult'],
  has_children: false,
  has_elderly: false,
  respiratory_sensitivity: false,
  work_start_hour: 9,
  work_end_hour: 18,
  commute_distance_km: 12,
  transport_mode: 'petrol_car',
  outdoor_exercise: true,
  indoor_cooking: 'moderate',
  has_air_purifier: false,
  budget_preference: 'medium',
  sustainability_goals: ['reduce_exposure'],
  language: 'en',
}

export const POPULAR_CITIES: LocationResult[] = [
  {
    place_id: 'delhi',
    name: 'New Delhi',
    formatted_address: 'New Delhi, Delhi, India',
    latitude: 28.6139,
    longitude: 77.209,
  },
  {
    place_id: 'mumbai',
    name: 'Mumbai',
    formatted_address: 'Mumbai, Maharashtra, India',
    latitude: 19.076,
    longitude: 72.8777,
  },
  {
    place_id: 'bengaluru',
    name: 'Bengaluru',
    formatted_address: 'Bengaluru, Karnataka, India',
    latitude: 12.9716,
    longitude: 77.5946,
  },
  {
    place_id: 'hyderabad',
    name: 'Hyderabad',
    formatted_address: 'Hyderabad, Telangana, India',
    latitude: 17.385,
    longitude: 78.4867,
  },
  {
    place_id: 'chennai',
    name: 'Chennai',
    formatted_address: 'Chennai, Tamil Nadu, India',
    latitude: 13.0827,
    longitude: 80.2707,
  },
  {
    place_id: 'kolkata',
    name: 'Kolkata',
    formatted_address: 'Kolkata, West Bengal, India',
    latitude: 22.5726,
    longitude: 88.3639,
  },
]

export const COMMUNITY_TYPES = [
  { value: 'residential', label: 'Residential Neighbourhood' },
  { value: 'apartment_association', label: 'Apartment Association (RWA)' },
  { value: 'school', label: 'School & Parent Community' },
  { value: 'office', label: 'Office & Workplace' },
  { value: 'local_commuters', label: 'Local Commuters Group' },
] as const

export const QUICK_QUESTIONS = [
  'Is it advisable to exercise outdoors this evening?',
  'When should I ventilate my home?',
  'How can I reduce indoor pollution without buying an expensive purifier?',
  'What precautions should elderly family members take?',
  'How can children manage severe winter smog?',
  'What is a sustainable alternative to my daily car commute?',
  'What community-level actions can reduce local emissions?',
] as const

/** Pick the primary AQI index in consistent preference order: US AQI -> NAQI -> EAQI -> first. */
export function selectPrimaryIndex(indexes?: AirQualityIndex[]): AirQualityIndex | undefined {
  if (!indexes || indexes.length === 0) return undefined
  return (
    indexes.find((i) => i.code === 'us_aqi') ||
    indexes.find((i) => i.code === 'ind_cpcb') ||
    indexes.find((i) => i.code === 'european_aqi') ||
    indexes[0]
  )
}
