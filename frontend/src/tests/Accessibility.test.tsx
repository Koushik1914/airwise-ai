import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, beforeEach } from 'vitest'
import axe from 'axe-core'
import LandingPage from '@/pages/LandingPage'
import ProfilePage from '@/pages/ProfilePage'
import AboutPage from '@/pages/AboutPage'
import ImpactCalculatorPage from '@/pages/ImpactCalculatorPage'
import RoutinePlannerPage from '@/pages/RoutinePlannerPage'
import Header from '@/components/layout/Header'
import { AppProvider } from '@/contexts/AppContext'

async function assertNoSeriousAxeViolations(container: HTMLElement) {
  const results = await axe.run(container)
  const serious = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  )
  expect(serious).toEqual([])
}

describe('WCAG Accessibility Checks (axe-core)', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  it('LandingPage, ProfilePage, AboutPage, ImpactCalculatorPage, RoutinePlannerPage, and Header pass axe in light mode', async () => {
    const pages = [
      <LandingPage key="landing" />,
      <ProfilePage key="profile" />,
      <AboutPage key="about" />,
      <ImpactCalculatorPage key="impact" />,
      <RoutinePlannerPage key="routine" />,
      <Header
        key="header"
        pageTitle="AirWise AI"
        onMobileMenuToggle={() => {}}
        mobileMenuOpen={false}
      />,
    ]

    for (const page of pages) {
      const { container } = render(
        <MemoryRouter>
          <AppProvider>{page}</AppProvider>
        </MemoryRouter>
      )
      await assertNoSeriousAxeViolations(container)
    }
  })

  it('LandingPage and ProfilePage pass axe in dark mode', async () => {
    localStorage.setItem('airwise_theme', 'dark')
    for (const page of [<LandingPage key="landing-dark" />, <ProfilePage key="profile-dark" />]) {
      const { container } = render(
        <MemoryRouter>
          <AppProvider>{page}</AppProvider>
        </MemoryRouter>
      )
      await assertNoSeriousAxeViolations(container)
    }
  })
})
