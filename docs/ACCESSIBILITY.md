# AirWise AI — Accessibility (WCAG 2.2 AA)

## Implemented Accessibility Controls

- **Skip Navigation:** `Layout.tsx` provides a keyboard-focusable `Skip to main content` link targeting `#main-content`.
- **Semantic Landmarks & Headings:** `<header>`, `<nav aria-label="Main navigation">`, `<main>`, `<aside>`, `<fieldset>`/`<legend>`, `<div role="region">` around the Leaflet map (`MapPage.tsx`), and ordered `<ol>` routine timelines.
- **Keyboard & Drawer/Popover Dismissal:** `Escape` closes both the header location dropdown (`Header.tsx`, which also exposes `aria-expanded`) and the mobile navigation drawer (`Layout.tsx`); `LocationSearch.tsx` implements full ARIA `combobox`/`listbox`/`option` roles with `ArrowDown`, `ArrowUp`, `Enter`, `Escape`, and `aria-activedescendant`.
- **Live Announcements (`aria-live`):** Async AI transcripts (`AssistantPage.tsx`), routine status updates (`RoutinePlannerPage.tsx`), impact calculation results (`ImpactCalculatorPage.tsx`), and `role="alert"` error banners use explicit ARIA live regions.
- **Accessible Form Validation:** `ImpactCalculatorPage.tsx` binds inline validation hints (`aria-invalid`, `aria-describedby`) and disables invalid submissions cleanly before network calls.
- **Visible Focus Indicators & Reduced Motion:** `frontend/src/index.css` enforces `:focus-visible` outlines and honors `@media (prefers-reduced-motion: reduce)`.
- **Non-Color-Only Pollution Indicators:** `AQIBadge.tsx` and severity guides pair color coding with explicit text categories, icons, and ARIA labels; `AQIChart.tsx`, `EmissionComparison.tsx`, and `MapPage.tsx` provide text and HTML table alternatives alongside charts/maps.

## Automated Verification (`axe-core` Light & Dark Mode)
- Verified in `frontend/src/tests/Accessibility.test.tsx` via `vitest` + `axe-core`:
  - **Light mode:** `LandingPage`, `ProfilePage`, `AboutPage`, `ImpactCalculatorPage`, `RoutinePlannerPage`, and `Header` — **0 critical or serious violations**.
  - **Dark mode:** `LandingPage` and `ProfilePage` — **0 critical or serious violations**.
