import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import Header from '@/components/layout/Header'
import MapPage from '@/pages/MapPage'
import { AppProvider } from '@/contexts/AppContext'

vi.mock('leaflet', () => {
  const mockLayer = { addTo: vi.fn().mockReturnThis() }
  const mockMarker = {
    addTo: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
    openPopup: vi.fn(),
  }
  const mockMap = { remove: vi.fn() }
  return {
    default: {
      map: vi.fn(() => mockMap),
      tileLayer: vi.fn(() => mockLayer),
      circle: vi.fn(() => mockLayer),
      circleMarker: vi.fn(() => mockMarker),
    },
  }
})

vi.mock('@/hooks/useAirQuality', () => ({
  useAirQuality: () => ({
    data: {
      location_name: 'New Delhi, India',
      latitude: 28.6139,
      longitude: 77.209,
      date_time: '2026-11-29T05:00:00Z',
      indexes: [{ code: 'us_aqi', display_name: 'US AQI (EPA)', aqi: 190, category: 'Unhealthy' }],
      pollutants: [],
      overall_aqi: 190,
      overall_category: 'Unhealthy',
      dominant_pollutant: 'pm25',
      data_source: 'Open-Meteo Air Quality API',
      is_estimate: true,
    },
    forecast: null,
    history: null,
    loading: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

describe('Header & MapPage Interactions', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('toggles theme, opens location dropdown, and closes on Escape', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Header
            pageTitle="Air Quality Dashboard"
            onMobileMenuToggle={vi.fn()}
            mobileMenuOpen={false}
          />
        </AppProvider>
      </MemoryRouter>
    )

    const locationBtn = screen.getByRole('button', { name: /Set location/i })
    expect(locationBtn).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(locationBtn)
    expect(locationBtn).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('combobox', { name: /search city/i })).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('combobox', { name: /search city/i })).not.toBeInTheDocument()

    const themeBtn = screen.getByRole('button', { name: /Switch to dark mode/i })
    await userEvent.click(themeBtn)
    expect(screen.getByRole('button', { name: /Switch to light mode/i })).toBeInTheDocument()
  })

  it('renders MapPage with accessible location summary and dispersion toggle', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <MapPage />
        </AppProvider>
      </MemoryRouter>
    )

    expect(screen.getByRole('region', { name: /Interactive OpenStreetMap/i })).toBeInTheDocument()
    expect(screen.getByText('Accessible Location Summary')).toBeInTheDocument()
    expect(screen.getAllByText(/190/).length).toBeGreaterThan(0)

    const toggle = screen.getByRole('switch')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'false')
  })
})
