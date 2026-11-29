import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import AssistantPage from '@/pages/AssistantPage'
import { AppProvider } from '@/contexts/AppContext'
import { clearAirQualityCache } from '@/hooks/useAirQuality'
import { api } from '@/services/api'

vi.mock('@/services/api', () => ({
  api: {
    chat: vi.fn(),
    getCurrentAirQuality: vi.fn().mockResolvedValue({
      location_name: 'New Delhi, India',
      latitude: 28.6139,
      longitude: 77.209,
      date_time: '2026-11-29T09:00:00Z',
      indexes: [],
      pollutants: [],
      overall_aqi: 220,
      overall_category: 'Very Unhealthy',
      data_source: 'Open-Meteo Air Quality API',
      is_estimate: true,
    }),
    getForecast: vi.fn().mockResolvedValue({
      location_name: 'New Delhi, India',
      latitude: 28.6139,
      longitude: 77.209,
      forecast_hours: [],
      data_source: 'Open-Meteo Air Quality API',
    }),
    getHistory: vi.fn().mockResolvedValue({
      location_name: 'New Delhi, India',
      latitude: 28.6139,
      longitude: 77.209,
      hours: [],
      data_source: 'Open-Meteo Air Quality API',
      available: true,
    }),
  },
}))

describe('AssistantPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAirQualityCache()
  })

  it('sends a message and displays response', async () => {
    vi.mocked(api.chat).mockResolvedValue({
      response: 'Prefer indoor stretching when AQI exceeds 200.',
      recommendations: [],
      is_fallback: false,
    })

    render(
      <MemoryRouter>
        <AppProvider>
          <AssistantPage />
        </AppProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/AQI 220/i)).toBeInTheDocument()
    })

    const input = screen.getByLabelText(/Ask AirWise AI a question/i)
    await userEvent.type(input, 'Should I exercise outside?')
    await userEvent.click(screen.getByRole('button', { name: /Send message/i }))

    await waitFor(() => {
      expect(screen.getByText(/Prefer indoor stretching when AQI exceeds 200/i)).toBeInTheDocument()
    })
  })

  it('shows fallback banner when fallback response is returned', async () => {
    vi.mocked(api.chat).mockResolvedValue({
      response: '[Rule-Based Fallback] Keep windows closed.',
      recommendations: [],
      is_fallback: true,
    })

    render(
      <MemoryRouter>
        <AppProvider>
          <AssistantPage />
        </AppProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/AQI 220/i)).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: /When should I ventilate my home/i }))

    await waitFor(() => {
      expect(screen.getByText(/Rule-based fallback mode active/i)).toBeInTheDocument()
    })
  })
})
