import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import DashboardPage from '@/pages/DashboardPage'
import { AppProvider } from '@/contexts/AppContext'
import { clearAirQualityCache } from '@/hooks/useAirQuality'
import { api } from '@/services/api'

vi.mock('@/services/api', () => ({
  api: {
    searchLocations: vi.fn().mockResolvedValue([]),
    getCurrentAirQuality: vi.fn(),
    getForecast: vi.fn(),
    getHistory: vi.fn(),
  },
}))

const mockAQ = {
  location_name: 'New Delhi',
  latitude: 28.6139,
  longitude: 77.209,
  date_time: '2026-11-28T08:00:00Z',
  indexes: [{ code: 'ind_cpcb', display_name: 'NAQI (India)', aqi: 265, category: 'Poor' }],
  pollutants: [
    {
      code: 'pm25',
      display_name: 'PM2.5',
      full_name: 'Fine Particulate Matter',
      concentration: 112.4,
      unit: 'µg/m³',
      dominant_pollutant: true,
    },
  ],
  health_recommendations: { generalPopulation: 'Avoid prolonged outdoor exertion.' },
  dominant_pollutant: 'pm25',
  overall_aqi: 265,
  overall_category: 'Poor',
  data_source: 'Google Air Quality API',
  is_estimate: true,
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    clearAirQualityCache()
  })

  it('renders current AQI and pollutants after loading', async () => {
    vi.mocked(api.getCurrentAirQuality).mockResolvedValue(mockAQ)
    vi.mocked(api.getForecast).mockResolvedValue({
      location_name: 'New Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      forecast_hours: [],
      data_source: 'Google Air Quality API',
    })
    vi.mocked(api.getHistory).mockResolvedValue({
      location_name: 'New Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      hours: [],
      data_source: 'Google Air Quality API',
      available: false,
      limitation_note: 'History requires active billing.',
    })

    render(
      <MemoryRouter>
        <AppProvider>
          <DashboardPage />
        </AppProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('265')).toBeInTheDocument()
    })
    expect(screen.getByText('PM2.5')).toBeInTheDocument()
    expect(screen.getByText(/Modeled Estimate/i)).toBeInTheDocument()
  })

  it('shows error state and retries on failure', async () => {
    vi.mocked(api.getCurrentAirQuality)
      .mockRejectedValueOnce(new Error('Service unavailable'))
      .mockResolvedValueOnce(mockAQ)
    vi.mocked(api.getForecast).mockResolvedValue({
      location_name: 'New Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      forecast_hours: [],
      data_source: 'Google Air Quality API',
    })
    vi.mocked(api.getHistory).mockResolvedValue({
      location_name: 'New Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      hours: [],
      data_source: 'Google Air Quality API',
      available: true,
    })

    render(
      <MemoryRouter>
        <AppProvider>
          <DashboardPage />
        </AppProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/Unable to fetch live air quality data/i)).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /Retry/i }))
    await waitFor(() => {
      expect(screen.getByText('265')).toBeInTheDocument()
    })
  })
})
