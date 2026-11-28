# AirWise AI — Google Cloud Cost Estimation & Optimization

## Free-Tier Allowances & Expected Usage

| Service | Free Tier Allowance | Pricing Beyond Free Tier | Billing Account Required? |
|---|---|---|---|
| Gemini API (`gemini-3.1-flash-lite`) | Free tier via AI Studio (RPM/RPD limits) | Pay-as-you-go token pricing if upgraded | No (free tier) |
| Air Quality API (Essentials) | 10,000 requests / month | $5.00 per 1,000 requests (10k–100k) | Yes |
| Geocoding API | $200 / tier free monthly cap (~40,000 calls) | ~$5.00 per 1,000 requests | Yes |
| Maps JavaScript API | 28,000 map loads / month (Essentials) | ~$7.00 per 1,000 loads | Yes |
| Google Cloud Run | 2M requests, 360k GB-sec, 180k vCPU-sec / month | Pay-per-use above free tier | Yes |
| Firebase Hosting | 10 GB storage, 360 MB/day transfer (Spark) | $0.026/GB storage, $0.15/GB transfer | No (Spark) / Yes (Blaze) |

## Implemented Cost Controls

- **TTL Caching:** Backend caches Air Quality responses for 5 minutes (`CACHE_TTL_SECONDS=300`) and Geocoding lookups for 1 hour. Client-side `useAirQuality` also caches for 5 minutes.
- **Debounced Search:** `LocationSearch.tsx` debounces queries by 350 ms and offers instant local selection for major cities.
- **Bounded Gemini Usage:** Output capped at 2,048–4,096 tokens; system context capped at 8,000 chars; Flash-Lite selected for lowest latency and cost.
- **Cloud Run Scale-to-Zero:** Configured for `min-instances=0`, `max-instances=3`, `timeout=60s`, `memory=512Mi`.
- **Rate Limiting:** `slowapi` enforces `30/minute` per client IP.

> **Important:** Google Cloud Billing **Budget Alerts do not automatically cap spending**—they only send notifications. Configure API quotas in Cloud Console (APIs & Services → Quotas) to enforce hard request ceilings.
