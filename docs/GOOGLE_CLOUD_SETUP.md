# Google Cloud & Firebase Setup Guide

## Required Google Services

1. **Google Gemini API (`generativelanguage.googleapis.com`)**
   - Obtain key at https://aistudio.google.com/app/apikey
   - Free tier available without billing for `gemini-3.1-flash-lite` (rate-limited).
2. **Google Maps Platform Air Quality API (`airquality.googleapis.com`)**
   - Enable in Cloud Console → APIs & Services → Library.
   - Requires an active Google Cloud Billing Account linked to the project (10,000 free calls/month Essentials tier).
3. **Google Geocoding API (`geocoding-backend.googleapis.com`)**
   - Enable for city search; requires billing account (40,000 free calls/month tier).
4. **Google Maps JavaScript API (`maps-backend.googleapis.com`)**
   - Enable for interactive map display; restrict the browser key (`VITE_MAPS_API_KEY`) by HTTP referrer (`https://<your-app>.web.app/*`, `http://localhost:5173/*`).
5. **Cloud Run (`run.googleapis.com`) & Firebase Hosting (`firebasehosting.googleapis.com`)**
   - Cloud Run hosts the FastAPI container (`min-instances=0`, `max-instances=3`, `memory=512Mi`, `cpu=1`).
   - Firebase Hosting serves the static Vite production bundle (`frontend/dist`).

## Restricting API Keys Securely

- **Server-side Maps Key (`GOOGLE_MAPS_API_KEY`):** Restrict to Air Quality API + Geocoding API; store in Cloud Run Secret Manager or environment secrets.
- **Browser Maps Key (`VITE_MAPS_API_KEY`):** Restrict to Maps JavaScript API + HTTP referrers only.
- **Gemini Key (`GEMINI_API_KEY`):** Kept strictly server-side in backend `.env` / Secret Manager.
