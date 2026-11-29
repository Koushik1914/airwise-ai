import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import ImpactCalculatorPage from '@/pages/ImpactCalculatorPage'
import { AppProvider } from '@/contexts/AppContext'
import { api } from '@/services/api'

vi.mock('@/services/api', () => ({
  api: {
    calculateImpact: vi.fn(),
  },
}))

describe('ImpactCalculatorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calculates and displays CO2e savings and methodology', async () => {
    vi.mocked(api.calculateImpact).mockResolvedValue({
      result: {
        current: {
          mode: 'petrol_car',
          daily_co2e_kg: 2.88,
          monthly_co2e_kg: 63.36,
          annual_co2e_kg: 760.32,
          emission_factor_g_per_km: 192,
          source: 'DEFRA 2024: Average petrol car',
        },
        alternative: {
          mode: 'metro',
          daily_co2e_kg: 0.405,
          monthly_co2e_kg: 8.91,
          annual_co2e_kg: 106.92,
          emission_factor_g_per_km: 27,
          source: 'UITP 2023: Metro/urban rail average',
        },
        daily_savings_kg: 2.475,
        monthly_savings_kg: 54.45,
        annual_savings_kg: 653.4,
        percentage_reduction: 85.9,
        equivalent_trees: 30.01,
        methodology: 'DEFRA 2024 methodology.',
        assumptions: ['Daily distance: 15 km'],
        disclaimer: 'Estimates only.',
      },
      explanation: 'Switching saves 653.4 kg CO2e annually.',
      language: 'en',
    })

    render(
      <MemoryRouter>
        <AppProvider>
          <ImpactCalculatorPage />
        </AppProvider>
      </MemoryRouter>
    )

    await userEvent.click(screen.getByRole('button', { name: /Calculate Environmental Impact/i }))

    await waitFor(() => {
      expect(screen.getAllByText('653.4 kg').length).toBeGreaterThan(0)
    })
    expect(screen.getByText('85.9%')).toBeInTheDocument()
    expect(screen.getByText(/Switching saves 653.4 kg CO2e annually/i)).toBeInTheDocument()
  })

  it('validates out-of-range commute inputs and displays API failure alert', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <ImpactCalculatorPage />
        </AppProvider>
      </MemoryRouter>
    )

    const distInput = screen.getByLabelText(/Daily Commute Distance/i)
    await userEvent.clear(distInput)
    await userEvent.type(distInput, '900')
    expect(distInput).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(/Must be between 0.1 and 500 km/i)).toBeInTheDocument()

    const submitBtn = screen.getByRole('button', { name: /Calculate Environmental Impact/i })
    expect(submitBtn).toBeDisabled()

    await userEvent.clear(distInput)
    await userEvent.type(distInput, '12')
    vi.mocked(api.calculateImpact).mockRejectedValueOnce(
      new Error('Service temporarily unavailable')
    )
    await userEvent.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Service temporarily unavailable/i)
    })
  })
})
