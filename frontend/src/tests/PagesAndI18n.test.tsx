import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import RoutinePlannerPage from '@/pages/RoutinePlannerPage'
import IndoorAdvisorPage from '@/pages/IndoorAdvisorPage'
import CommunityPage from '@/pages/CommunityPage'
import ProfilePage from '@/pages/ProfilePage'
import Sidebar from '@/components/layout/Sidebar'
import { AppProvider } from '@/contexts/AppContext'
import { api } from '@/services/api'

vi.mock('@/services/api', () => ({
  api: {
    generateRoutine: vi.fn(),
    getIndoorRecommendations: vi.fn(),
    getCommunityRecommendations: vi.fn(),
    searchLocations: vi.fn().mockResolvedValue([]),
  },
}))

describe('Routine, Indoor, Community, Profile & Multilingual UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('generates daily routine timeline', async () => {
    vi.mocked(api.generateRoutine).mockResolvedValue({
      date: '2026-11-28',
      location: 'New Delhi',
      activities: [
        {
          time_slot: '2:00 PM',
          activity: 'Short outdoor walk',
          pollution_context: 'Lower afternoon AQI',
          reason: 'Better dispersion',
          alternative: 'Indoor stretch',
          expected_benefit: 'Lower exposure',
          aqi_at_time: 145,
        },
      ],
      overall_advice: 'Check live AQI before going out.',
      best_outdoor_window: '1:30–3:30 PM',
      worst_outdoor_period: '7:00–9:30 AM',
      is_fallback: false,
    })

    render(
      <MemoryRouter>
        <AppProvider>
          <RoutinePlannerPage />
        </AppProvider>
      </MemoryRouter>
    )

    await userEvent.click(screen.getByRole('button', { name: /Generate Daily Routine/i }))
    await waitFor(() => {
      expect(screen.getByText('Short outdoor walk')).toBeInTheDocument()
    })
    expect(screen.getByText('1:30–3:30 PM')).toBeInTheDocument()
  })

  it('renders indoor recommendations across tabs', async () => {
    vi.mocked(api.getIndoorRecommendations).mockResolvedValue([
      {
        category: 'no_cost',
        title: 'Damp mopping daily',
        description: 'Avoids dust resuspension.',
        implementation_steps: ['Use damp mop'],
        priority: 'high',
        cost_estimate: 'Free',
      },
      {
        category: 'low_cost',
        title: 'Run kitchen exhaust',
        description: 'Vents cooking fumes.',
        implementation_steps: ['Switch on fan'],
        priority: 'medium',
        cost_estimate: '₹1,500',
      },
    ])

    render(
      <MemoryRouter>
        <AppProvider>
          <IndoorAdvisorPage />
        </AppProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Damp mopping daily')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('tab', { name: /Low-Cost/i }))
    expect(screen.getByText('Run kitchen exhaust')).toBeInTheDocument()
  })

  it('renders community recommendations and checklist', async () => {
    vi.mocked(api.getCommunityRecommendations).mockResolvedValue([
      {
        title: 'No-idling school zone',
        category: 'community',
        priority: 'high',
        recommendation: 'Turn off engines at pickup.',
        explanation: 'Cuts NO2 near gates.',
        supporting_data: null,
        expected_benefit: 'Cleaner air for students',
        action_steps: ['Install sign'],
        safety_notes: null,
        is_fallback: false,
      },
    ])

    render(
      <MemoryRouter>
        <AppProvider>
          <CommunityPage />
        </AppProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('No-idling school zone')).toBeInTheDocument()
    })
    expect(screen.getByText(/Your Local Action Checklist/i)).toBeInTheDocument()
  })

  it('saves profile and switches UI language', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Sidebar collapsed={false} onToggle={() => {}} />
          <ProfilePage />
        </AppProvider>
      </MemoryRouter>
    )

    await userEvent.click(screen.getByRole('button', { name: /Switch language to Hindi/i }))
    expect(screen.getByText('डैशबोर्ड')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Save Preferences/i }))
    expect(screen.getByText(/Profile saved locally/i)).toBeInTheDocument()
    expect(localStorage.getItem('airwise_profile')).not.toBeNull()
  })
})
