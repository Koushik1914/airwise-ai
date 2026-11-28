# AirWise AI — LinkedIn Post Draft

> Note: Update `<DEPLOYED_APP_URL>` once Cloud Run & Firebase Hosting are deployed and verified, before posting manually.

---

Thrilled to share **AirWise AI** (*Breathe Smarter. Live Cleaner.*), built for **Challenge 6: Urban Air Quality Assistant**!

Severe winter smog and urban air pollution affect millions of families—especially children, elderly relatives, and people with respiratory sensitivities—yet raw AQI numbers rarely tell households *what to do right now*.

**AirWise AI** bridges real-time environmental intelligence with actionable, transparent family guidance:
- **Real-Time Air Quality Dashboard:** Integrates **Google Maps Platform Air Quality API** & **Geocoding API** with Indian CPCB (`ind_cpcb`) / Universal AQI standard clarity and modeled-estimate transparency.
- **Gemini AI Assistant (`google-genai` SDK + `gemini-3.1-flash-lite`):** Grounded in local AQI and household profiles, answering questions on outdoor exercise, home ventilation, and smog precautions in **English, Hindi, Telugu, and Tamil**.
- **AI Daily Routine Planner & Indoor Advisor:** Schedules lower-pollution windows and organizes no-cost, low-cost, and HEPA equipment strategies (explicitly filtering unsafe ozone cleaners).
- **Deterministic CO2e Impact Calculator:** Compares 10 commute modes using **UK DEFRA 2024**, **UITP 2023**, and **USDA** benchmarks, paired with Recharts visualizations and Gemini plain-language explanations.
- **Interactive Air Quality Map & Community Action Center:** Combines Google Maps JS API, heatmap tile overlays, and local action checklists.

**Tech Stack:** React 19, TypeScript (strict), Tailwind CSS, Radix UI, Recharts, Python 3.11, FastAPI, Pydantic, HTTPX, Google Gemini API, Google Maps Platform, Cloud Run & Firebase Hosting.

- GitHub Repository: https://github.com/Koushik1914/airwise-ai
- Live App: `<DEPLOYED_APP_URL>`

#AirQuality #GenerativeAI #GoogleGemini #GoogleCloud #GoogleMapsPlatform #CleanAir #Sustainability #FastAPI #React #TypeScript
