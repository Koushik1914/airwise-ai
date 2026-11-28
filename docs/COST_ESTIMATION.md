# AirWise AI — Cost Estimation & Optimization

## Free-Tier Allowances & Expected Usage

| Service | Free Tier / Cost | Billing Required? | Usage Notes |
|---|---|---|---|
| **Google Gemini API (`gemini-3.1-flash-lite`)** | Free tier via AI Studio (RPM/RPD limits) | No | Exclusive runtime generative AI service |
| **Open-Meteo Air Quality API** | Free for non-commercial / evaluation use (generous rate limits) | No | Current AQI, 24h history, 24h forecast |
| **Open-Meteo Geocoding API** | Free | No | City & neighbourhood coordinate search |
| **OpenStreetMap + Leaflet** | Free (with attribution & fair-use tile policy) | No | Interactive pollution map rendering |
| **Vercel / Render / GitHub Pages / HF Spaces** | Free Hobby / Free Web Service tiers | No | Public HTTPS hosting without charges |

## Implemented Cost & Efficiency Controls

- **TTL Caching:** Backend caches Air Quality responses for 5 minutes (`CACHE_TTL_SECONDS=300`) and Geocoding lookups for 1 hour. Client-side `useAirQuality` also caches for 5 minutes.
- **Debounced Search:** `LocationSearch.tsx` debounces queries by 350 ms and offers instant local selection for major Indian cities.
- **Bounded Gemini Usage:** Output capped at 2,048–4,096 tokens; system context capped at 8,000 chars; Flash-Lite selected for lowest latency and cost.
- **Rate Limiting:** `slowapi` enforces `30/minute` per client IP.

> **Note:** If you later migrate environmental data/maps back to Google Cloud / Maps Platform, remember that Google Cloud Billing **Budget Alerts do not automatically cap spending**—configure hard quotas under APIs & Services → Quotas.
