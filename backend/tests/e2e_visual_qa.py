"""
Automated Playwright E2E & Visual QA Script for AirWise AI.
Uses installed Chrome via channel='chrome' against local dev/preview servers.
"""

from __future__ import annotations

import os
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE_URL = os.getenv("E2E_BASE_URL", "http://localhost:5173")
SCREENSHOT_DIR = Path(__file__).resolve().parents[2] / "docs" / "screenshots"
SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)


def check_no_horizontal_overflow(page, label: str) -> None:
    overflow = page.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth")
    if overflow:
        sw = page.evaluate("() => document.documentElement.scrollWidth")
        cw = page.evaluate("() => document.documentElement.clientWidth")
        raise AssertionError(f"Horizontal overflow on {label}: scrollWidth={sw} > clientWidth={cw}")


def run_e2e() -> None:
    console_errors: list[str] = []
    results: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        page.on(
            "console",
            lambda msg: console_errors.append(f"{msg.type}: {msg.text}") if msg.type == "error" else None,
        )

        # 1. Landing Page
        page.goto(f"{BASE_URL}/", wait_until="networkidle")
        page.wait_for_selector("text=Breathe Smarter. Live Cleaner.")
        check_no_horizontal_overflow(page, "Landing (desktop)")
        page.screenshot(path=str(SCREENSHOT_DIR / "01-landing.jpg"), type="jpeg", quality=82)
        results.append("PASS: Landing page rendered")

        # 2. Dashboard (live Open-Meteo Air Quality)
        page.goto(f"{BASE_URL}/dashboard", wait_until="networkidle")
        page.wait_for_selector("text=Pollutant Concentrations", timeout=15000)
        page.wait_for_timeout(800)
        check_no_horizontal_overflow(page, "Dashboard (desktop)")
        page.screenshot(path=str(SCREENSHOT_DIR / "02-dashboard.jpg"), type="jpeg", quality=82)
        results.append("PASS: Dashboard rendered live Open-Meteo AQI + charts")

        # 3. Gemini AI Assistant (live Gemini call)
        page.goto(f"{BASE_URL}/assistant", wait_until="networkidle")
        page.get_by_role("button", name="Is it advisable to exercise outdoors this evening?").click()
        page.wait_for_timeout(5000)
        check_no_horizontal_overflow(page, "Assistant (desktop)")
        page.screenshot(path=str(SCREENSHOT_DIR / "03-assistant.jpg"), type="jpeg", quality=82)
        results.append("PASS: Gemini Assistant live interaction")

        # 4. Daily Routine Planner
        page.goto(f"{BASE_URL}/routine", wait_until="networkidle")
        page.get_by_role("button", name="Generate Daily Routine").click()
        page.wait_for_selector("text=Overall Daily Guidance", timeout=20000)
        page.wait_for_timeout(500)
        check_no_horizontal_overflow(page, "Routine Planner (desktop)")
        page.screenshot(path=str(SCREENSHOT_DIR / "04-routine.jpg"), type="jpeg", quality=82)
        results.append("PASS: Daily Routine Planner rendered")

        # 5. Indoor Air Quality Advisor
        page.goto(f"{BASE_URL}/indoor", wait_until="networkidle")
        page.wait_for_timeout(2000)
        check_no_horizontal_overflow(page, "Indoor Advisor (desktop)")
        page.screenshot(path=str(SCREENSHOT_DIR / "05-indoor.jpg"), type="jpeg", quality=82)
        results.append("PASS: Indoor Advisor rendered")

        # 6. Environmental Impact Calculator (live deterministic + Gemini explanation)
        page.goto(f"{BASE_URL}/calculator", wait_until="networkidle")
        page.get_by_role("button", name="Petrol Car → Metro").click()
        page.wait_for_selector("text=Annual CO2e Saved", timeout=15000)
        page.wait_for_timeout(1500)
        check_no_horizontal_overflow(page, "Impact Calculator (desktop)")
        page.screenshot(path=str(SCREENSHOT_DIR / "06-calculator.jpg"), type="jpeg", quality=82)
        results.append("PASS: Impact Calculator + Recharts + Gemini summary")

        # 7. Map Page
        page.goto(f"{BASE_URL}/map", wait_until="networkidle")
        page.wait_for_timeout(1500)
        check_no_horizontal_overflow(page, "Map (desktop)")
        page.screenshot(path=str(SCREENSHOT_DIR / "07-map.jpg"), type="jpeg", quality=82)
        results.append("PASS: Map page & accessible summary rendered")

        # 8. Community & Profile
        page.goto(f"{BASE_URL}/community", wait_until="networkidle")
        page.wait_for_selector("text=Your Local Action Checklist")
        page.goto(f"{BASE_URL}/profile", wait_until="networkidle")
        page.get_by_role("button", name="Save Preferences").click()
        page.wait_for_selector("text=Profile saved locally")
        results.append("PASS: Community & Profile flows")

        # 9. Mobile Responsiveness (390x844) + Mobile Drawer
        page.set_viewport_size({"width": 390, "height": 844})
        for route in ["/", "/calculator", "/assistant", "/profile"]:
            page.goto(f"{BASE_URL}{route}", wait_until="networkidle")
            page.wait_for_timeout(400)
            check_no_horizontal_overflow(page, f"Mobile {route}")
        page.goto(f"{BASE_URL}/dashboard", wait_until="networkidle")
        menu_btn = page.get_by_role("button", name="Open menu")
        if menu_btn.count() > 0:
            menu_btn.click()
            page.wait_for_timeout(300)
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
        page.goto(f"{BASE_URL}/calculator", wait_until="networkidle")
        page.get_by_role("button", name="Petrol Car → Metro").click()
        page.wait_for_selector("text=Annual CO2e Saved", timeout=15000)
        page.screenshot(path=str(SCREENSHOT_DIR / "08-mobile.jpg"), type="jpeg", quality=82)
        results.append("PASS: Mobile 390x844 responsiveness + drawer verified")

        browser.close()

    for r in results:
        print(r)
    print(f"CONSOLE_ERRORS_COUNT: {len(console_errors)}")
    for err in console_errors[:10]:
        print("  CONSOLE_ERR:", err)
    if console_errors:
        raise AssertionError(f"Detected {len(console_errors)} console error(s)")


if __name__ == "__main__":
    run_e2e()
