# AirWise AI — Accessibility (WCAG 2.2 AA)

## Implemented Accessibility Controls

- **Skip Navigation:** `Layout.tsx` includes a keyboard-focusable `Skip to main content` link targeting `#main-content`.
- **Semantic Landmarks & Headings:** `<header>`, `<nav aria-label="Main navigation">`, `<main>`, `<aside>`, `<fieldset>`/`<legend>`, and ordered `<ol>` routine timelines.
- **Visible Focus Indicators & Reduced Motion:** `frontend/src/index.css` enforces `:focus-visible` outlines and honors `@media (prefers-reduced-motion: reduce)`.
- **Non-Color-Only Pollution Indicators:** `AQIBadge.tsx` and the CPCB severity guide pair color coding with explicit text categories (`Good`, `Satisfactory`, `Moderate`, `Poor`, `Very Poor`, `Severe`), icons, and ARIA labels.
- **Accessible Charts & Maps:** `AQIChart.tsx` provides screen-reader summary text and `role="img"` labels; `EmissionComparison.tsx` pairs the Recharts bar chart with a complete HTML data table; `MapPage.tsx` provides a persistent text-based location summary alongside the interactive map.
- **Keyboard-Navigable Search:** `LocationSearch.tsx` implements ARIA `combobox`/`listbox`/`option` roles with `ArrowDown`, `ArrowUp`, `Enter`, and `Escape` keyboard support.
- **Automated Verification:** Verified with `axe-core` in Vitest (`src/tests/Accessibility.test.tsx`).
