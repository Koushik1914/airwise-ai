import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import LocationSearch from '@/components/location/LocationSearch'
import { AppProvider } from '@/contexts/AppContext'
import { api } from '@/services/api'

vi.mock('@/services/api', () => ({
  api: {
    searchLocations: vi.fn(),
  },
}))

describe('LocationSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('shows quick cities on focus and selects a city via keyboard', async () => {
    const onSelect = vi.fn()
    render(
      <AppProvider>
        <LocationSearch onSelect={onSelect} />
      </AppProvider>
    )

    const input = screen.getByRole('combobox', { name: /search city/i })
    await userEvent.click(input)
    expect(screen.getByText('Quick Select Cities')).toBeInTheDocument()

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0][0].name).toBe('New Delhi')
  })

  it('fetches API results for queries >= 2 characters and closes on Escape', async () => {
    vi.mocked(api.searchLocations).mockResolvedValue([
      {
        place_id: 'pune-1',
        name: 'Pune',
        formatted_address: 'Pune, Maharashtra, India',
        latitude: 18.5204,
        longitude: 73.8567,
      },
    ])

    const onSelect = vi.fn()
    render(
      <AppProvider>
        <LocationSearch onSelect={onSelect} />
      </AppProvider>
    )

    const input = screen.getByRole('combobox', { name: /search city/i })
    await userEvent.type(input, 'Pune')

    await waitFor(() => {
      expect(screen.getByText('Pune, Maharashtra, India')).toBeInTheDocument()
    })

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('falls back cleanly when API search fails', async () => {
    vi.mocked(api.searchLocations).mockRejectedValue(new Error('Network down'))

    render(
      <AppProvider>
        <LocationSearch onSelect={vi.fn()} />
      </AppProvider>
    )

    const input = screen.getByRole('combobox', { name: /search city/i })
    await userEvent.type(input, 'Mumbai')

    await waitFor(() => {
      expect(screen.getByText('Mumbai, Maharashtra, India')).toBeInTheDocument()
    })

    await userEvent.clear(input)
    await userEvent.type(input, 'XyzNonExistentCity')
    await waitFor(() => {
      expect(screen.getByText(/Location search unavailable/i)).toBeInTheDocument()
    })
  })
})
