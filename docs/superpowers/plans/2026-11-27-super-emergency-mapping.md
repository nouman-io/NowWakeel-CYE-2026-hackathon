# Super Emergency Mapping & Live Tracking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade WakeelNow's Emergency mapping and live GPS tracking across both Client and Lawyer portals so nearby discovery, lawyer radar, smooth live tracking, and OSRM road routes/ETA work seamlessly together.

**Architecture:** Keep PostgreSQL Haversine + FastAPI + Supabase Realtime SSE invalidation + MapLibre/MapTiler + OSRM. Eliminate the post-accept double-consent bottleneck, expose coarse client broadcast coordinates on the lawyer radar, persist lawyer GPS heartbeat across reloads, and upgrade MapLibre marker management to in-place smooth interpolation without resetting zoom/pan.

**Tech Stack:** FastAPI, SQLAlchemy, Next.js 16 (App Router), React 19, TypeScript, MapLibre GL 6, Supabase Realtime.

---

### Task 1: Add root `.env.example` template
- [ ] Create `/home/fazi/NowWakeel/.env.example` documenting all backend environment variables (`APP_ENVIRONMENT`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_STORAGE_SECRET`, `MAPTILER_GEOCODING_KEY`, `OSRM_BASE_URL`, `CORS_ORIGINS`, `DEMO_LAWYERS_ENABLED`, `DEMO_PAYMENTS_ENABLED`).

### Task 2: Backend Emergency Precision, Radar Coordinates & Streamlined Consent
- [ ] Update `services/api/app/modules/emergency/service.py`:
  - Increase discovery/offer lawyer coordinate precision in `candidates()` and `_offers_for_intake()` from `round(..., 2)` to `round(..., 4)`.
  - Return rounded (`round(..., 4)`) `clientLatitude` and `clientLongitude` in `lawyer_radar()` from `search_latitude` / `search_longitude` when available.
  - Auto-populate `tracking_confirmed_at = clock_timestamp()` in `urgent_meetings` inside `accept()` and `choose_offer()` when `mode == "ON_SITE"` and `share_location` is enabled.
- [ ] Update `services/api/app/modules/emergency/gps_store.py`:
  - Reduce minimum sample interval in `sample()` from 5 seconds to 3 seconds for smoother live updates.
- [ ] Verify Python syntax with `python3 -m py_compile`.

### Task 3: Smooth Map Engine, Custom Pins & Recenter Control
- [ ] Update `apps/web/src/features/emergency/location-map.tsx`:
  - Maintain persistent `Marker` refs (`meeting`, `lawyer`, `nearbyLawyers`, `clientRequests`) and update positions in-place via `setLngLat(...)` with `requestAnimationFrame` interpolation for the live `lawyer` marker.
  - Add `clientRequests` prop for plotting incoming client broadcasts on the Lawyer Radar map.
  - Only auto-fit bounds once when coordinates first appear (or when user clicks the **Recenter** button), preserving manual pan/zoom during live tracking.
  - Render custom justice-scale SVG pins matching WakeelNow's navy (`#141b2b`) and gold (`#f5c518`) theme.
- [ ] Update `apps/web/src/features/emergency/portal.css` with styles for the recenter control, live lawyer pin, and client broadcast pin.

### Task 4: High-Accuracy GPS, Auto-Resume Heartbeat & Live Trip Controls
- [ ] Update `apps/web/src/features/emergency/gps.ts`:
  - Use `enableHighAccuracy: true` and 4s / 5m update thresholds.
- [ ] Update `apps/web/src/features/emergency/presence-panel.tsx`:
  - Persist `locationSource` (`"gps"` | `"pin"`) and pin coordinates in `sessionStorage` so lawyer live location auto-resumes across page refreshes while `accepting` is true.
- [ ] Update `apps/web/src/features/emergency/coordination-map.tsx`:
  - Default `allowRouting` to `true` when `meeting` is present, auto-start lawyer GPS sharing on active `ON_SITE` requests when `needsConsent` is false (with explicit Stop/Resume buttons), and render a clean live ETA/distance bar.

### Task 5: Lawyer Radar Interactive Map UI
- [ ] Update `apps/web/src/features/emergency/lawyer-radar.tsx`:
  - Add `<LocationMap appearance="dispatch" />` displaying the lawyer's own location (`radar.presence`), incoming client broadcast pins (`clientLatitude`, `clientLongitude`), and active request radius.
  - Keep existing `.emergency-card`, `.emergency-action`, and `.emergency-radar-card` styling intact.
