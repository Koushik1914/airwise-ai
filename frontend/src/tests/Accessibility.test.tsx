import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import axe from 'axe-core'
import LandingPage from '@/pages/LandingPage'
import ProfilePage from '@/pages/ProfilePage'
import AboutPage from '@/pages/AboutPage'
import { AppProvider } from '@/contexts/AppContext'

async function runAxe(container: HTMLElement) {
  const results = await axe.run(container)
  return results.violations
}

describe('WCAG Accessibility Checks (axe-core)', () => {
  it('LandingPage has zero critical or serious axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <AppProvider>
          <LandingPage />
        </AppProvider>
      </MemoryRouter>
    )
    const violations = await runAxe(container)
    const serious = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    expect(serious).toEqual([])
  })

  it('ProfilePage has zero critical or serious axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <AppProvider>
          <ProfilePage />
        </AppProvider>
      </MemoryRouter>
    )
    const violations = await runAxe(container)
    const serious = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    expect(serious).toEqual([])
  })

  it('AboutPage has zero critical or serious axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <AppProvider>
          <AboutPage />
        </AppProvider>
      </MemoryRouter>
    )
    const violations = await runAxe(container)
    const serious = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    expect(serious).toEqual([])
  })
})
