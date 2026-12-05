# WakeelNow_CYE_hackathon_2026

**Legal access, reimagined for Pakistan.**  
WakeelNow is a full-stack legal assistance marketplace connecting clients with Bar-verified advocates across Pakistan for **Planned Consultations**, **Real-Time Emergency Legal Dispatch**, and **Private Case Workspaces**.

---

## Links

| Resource | URL / Location |
|---|---|
| **Live Application** | https://wakeelnow-68ee5580be98.herokuapp.com |
| **API Health Endpoint** | https://wakeelnow-68ee5580be98.herokuapp.com/api/v1/health |
| **GitHub Repository** | https://github.com/nouman-io/NowWakeel |
| **Demo Video (≤ 2 min)** | https://drive.google.com/drive/folders/1S_YmeaVCN1TjLzlmKZKIr-fXcpHXwx2p?usp=sharing |
| **Pitch Deck** | [WakeelNow_Hackathon_Pitch_Deck.pdf](docs/WakeelNow_Hackathon_Pitch_Deck.pdf) |

---

## Problem & Solution

### The Problem
In Pakistan, finding a trustworthy lawyer still relies heavily on personal referrals and word-of-mouth. Clients face three major barriers:
1. **No transparent discovery:** Citizens cannot easily compare verified Bar Council advocates, specialties, and upfront fees across cities or languages (English, Urdu, Roman Urdu).
2. **No urgent legal response:** During emergencies (police detention, eviction threats, domestic safety, court deadlines, cyber threats), calling around wastes critical minutes.
3. **Fragmented coordination:** Appointments, documents, case messaging, and on-site locations happen over scattered chats with no audit trail, malware scanning, or privacy boundary.

### Our Solution
WakeelNow replaces guesswork with a **client-choice-first, security-hardened legal marketplace**:
- **Multilingual Practice Catalog:** Search **38 canonical legal practice areas** with English, Urdu script, and Roman-Urdu aliases, transparent PKR pricing, and verified advocate profiles.
- **Planned Consultations:** Structured intake briefs, duration-aligned time slots in `Asia/Karachi`, conflict-free capacity holds, rescheduling, and case handoff.
- **Emergency Legal Dispatch:** InDrive-style real-time dispatch across **8 urgent categories** with configurable search radius (`5–400 km`), advocate counter-offers, live MapLibre maps, OSRM road ETA, consented live GPS tracking, and peer-to-peer WebRTC voice/video calls.
- **Private Case Workspace:** Participant-scoped case timelines, idempotent messaging with read receipts, private file sharing (scanned via ClamAV when configured), completion workflow, reviews, and dispute resolution.

---

## Judge Walkthrough (How to Test)

Open the live URL in a **private/incognito window** to verify both public and authenticated flows:

1. **Public Discovery (No Login Required):**
   - Landing page `/` → **Explore Legal Services** (`/lawyers`) and **Practice Areas** (`/practice-areas` — supports English, Urdu, and Roman Urdu search such as `"talaq"`, `"jaidad"`, `"faujdari"`).
   - Check `/how-it-works`, `/fees`, `/verification`, and `/urgent-help`.
   - Verify live backend health at `/api/v1/health` (`{"status":"OK"}`).
2. **Client Onboarding & Planned Booking:**
   - Sign up via `/auth/signup/client` → confirm email → complete profile & terms (`/auth/complete-profile`).
   - Browse `/client/non-emergency/start` → create brief → choose advocate → pick Pakistan-time slot → submit request.
3. **Emergency Legal Dispatch:**
   - Open `/client/emergency/start` → pick one of 8 categories → select phone, video, or on-site → view nearby online advocates on the MapLibre map (`/client/emergency/available-lawyers`) → broadcast or send a direct request.
   - Accepted on-site requests unlock consented GPS tracking and OSRM road route ETA; accepted phone/video requests unlock in-app WebRTC calling.
4. **Advocate & Admin Verification Portals:**
   - Advocates register at `/auth/signup/lawyer`, submit Bar Council credentials & documents at `/lawyer/onboarding`, configure PKR services (`/lawyer/services`), availability (`/lawyer/calendar`), and go online on the Emergency Driver Console (`/lawyer/urgent`).
   - Reviewers/Admins manage applications, client CNIC checks, user restrictions, operations, and audit logs under `/admin/*`.

---

## System Architecture

```mermaid
flowchart LR
  Browser["Browser Client<br/>(Next.js UI, MapLibre GL, WebRTC, Geolocation)"]
  Next["Next.js 16 Server<br/>(App Router, Auth Proxy, API BFF, SSE Bridge)"]
  FastAPI["FastAPI Modular Monolith<br/>(REST /api/v1, Auth Guard, Business Rules)"]
  DB[("Supabase PostgreSQL<br/>(wakeelnow schema, RLS, 22 Alembic migrations)")]
  Auth["Supabase Auth<br/>(Email/Password, Google OAuth, Sessions)"]
  Storage["Supabase Storage<br/>(Private bucket: wakeelnow-verification)"]
  Realtime["Supabase Realtime<br/>(Private Broadcast: wakeelnow:urgent:&lt;uid&gt;)"]
  Geo["Geo & Routing APIs<br/>(MapTiler / OSM / Nominatim / OSRM)"]
  ICE["WebRTC NAT Traversal<br/>(Google & Cloudflare STUN / Optional Coturn TURN)"]
  Scan["ClamAV Scanner<br/>(Optional Fail-Closed Malware Scan)"]

  Browser <-->|"HTTPS / SSR / SSE"| Next
  Browser <-->|"DTLS-SRTP Media"| ICE
  Browser -.->|"Map Tiles & Fallback Geo"| Geo
  Next <-->|"Internal HTTP + Bearer JWT"| FastAPI
  Next <-->|"Cookie Session (@supabase/ssr)"| Auth
  Next <-->|"Private Realtime Subscribe"| Realtime
  FastAPI <-->|"Verify Token (/auth/v1/user)"| Auth
  FastAPI <-->|"Psycopg 3 + TLS verify-full"| DB
  FastAPI <-->|"Server Secret REST (/storage/v1)"| Storage
  FastAPI -->|"realtime.send()"| Realtime
  FastAPI <-->|"Geocoding & OSRM Routing"| Geo
  FastAPI -->|"clamscan"| Scan
```

- **Unified Launcher (`scripts/heroku_start.py`):** Runs FastAPI (`uvicorn`) on loopback port `8000`, waits for `/api/v1/health`, and launches Next.js (`0.0.0.0:$PORT`) in single-dyno mode (`WAKEELNOW_HEROKU_ROLE=all`), or splits cleanly into separate `web` and `api` dynos.
- **Observability:** Structured JSON logs, `X-Request-Id` correlation, and `Server-Timing` headers (`api;dur=..., auth;dur=...`, `session;dur=..., identity;dur=...`).

---

## A–Z Technology Stack

| Layer | Technology / Package | Version / Spec | Purpose |
|---|---|---|---|
| **Frontend Framework** | Next.js (App Router, Turbopack) | `16.1.0` | SSR, static public routes, API proxy handlers, Server Actions |
| **UI & Language** | React & TypeScript | React `19.2.0`, TS `5.9` | Type-safe UI components & domain workflows |
| **Styling & Visuals** | CSS Modules + Global CSS (`styles.css`) | Custom | Editorial & workspace UI, custom SVG marks, 3D WebP legal artwork |
| **Maps Engine** | MapLibre GL JS (`maplibre-gl`) | `6.19.0` | Interactive vector/raster maps, radius circles, live pins + `/api/map-worker` |
| **Real-Time & Media** | SSE (`ReadableStream`) + WebRTC | Browser Native APIs | Live broadcast invalidations & DTLS-SRTP peer-to-peer calls |
| **Backend Framework** | FastAPI + Uvicorn | FastAPI `>=0.115`, Uvicorn `>=0.34` | Modular REST API (`/api/v1`), OpenAPI docs, retention cleanup loop |
| **Validation & Config** | Pydantic & `pydantic-settings` | `>=2.8` | Strict schema validation (`extra="forbid"`), environment config |
| **Database & Pooling** | SQLAlchemy + Psycopg 3 (`psycopg[binary]`) | SQLAlchemy `2.0`, Psycopg `3.2+` | Connection pooling, parameterized SQL, row-level locks |
| **Schema Migrations** | Alembic | `>=1.15` | 22 versioned migrations (`0001_baseline` → `0022_urgent_radius_range`) |
| **Auth & JWT** | `@supabase/ssr`, `@supabase/supabase-js`, `PyJWT` | `0.12.7`, `2.119.2`, `2.10+` | HttpOnly session cookies, OAuth callback, JWT verification |
| **HTTP Client** | `httpx` | `>=0.28` | Outbound integrations (Supabase Auth/Storage, MapTiler, OSRM) |
| **File Inspection** | `Pillow` (`>=13.0`) & `pypdf` (`>=6.10`) | Latest | Pixel/container image verification, JPEG normalization, strict PDF check |
| **Malware Scanning** | ClamAV (`clamscan` / `freshclam`) | Optional | Fail-closed virus scan on evidence & case documents |
| **Testing & Lint** | Playwright (`1.56`), Pytest (`8+`), Node Test, ESLint `9` | Full stack | E2E tests, backend tests, unit tests, typecheck, zero-warning lint |
| **Deployment** | Heroku (`heroku-24` Cedar) | Node `24.x` + Python | `Procfile` release migrations + `scripts/heroku_start.py` |

---

## External APIs, Providers & Integrations (Where Everything Comes From)

| Service / API | Source / Provider | Endpoint / Protocol | Purpose in Project | Fallback / Notes |
|---|---|---|---|---|
| **Authentication & OAuth** | **Supabase Auth** | `https://<ref>.supabase.co/auth/v1` | Signup, email confirmation, Google Sign-In, recovery, token verification | Required for protected portals (`services/api/app/core/auth.py`) |
| **Relational Database** | **Supabase PostgreSQL** | `aws-1-ap-southeast-1.pooler.supabase.com:5432` | Private `wakeelnow` schema (49+ tables), RLS, transactional locks | `verify-full` TLS (`services/api/certs/supabase-ca.crt`) |
| **Private Object Storage** | **Supabase Storage** | `https://<ref>.supabase.co/storage/v1` | Private `wakeelnow-verification` bucket (PDF/JPEG/PNG up to 20 MiB) | Server-mediated via `SUPABASE_STORAGE_SECRET` |
| **Realtime Broadcast** | **Supabase Realtime** | `realtime.send(...)` (`wakeelnow:urgent:<uid>`) | Private `refresh`, `position`, `call`, `case` event invalidations | Next.js SSE bridge (`/api/urgent-events`) + polling fallback |
| **Geocoding (Primary)** | **MapTiler Geocoding API** | `https://api.maptiler.com/geocoding/{q}.json` | Pakistan (`country=pk`) forward & reverse address lookup | Falls back to OpenStreetMap Nominatim when unconfigured |
| **Geocoding (Fallback)** | **OpenStreetMap Nominatim** | `https://nominatim.openstreetmap.org/search` & `/reverse` | Client address search & reverse lookup when MapTiler is unset | Built into `apps/web/src/features/emergency/locations.ts` |
| **Map Tiles** | **MapTiler** / **OpenStreetMap** | MapTiler Style JSON / `tile.openstreetmap.org` | Map tiles rendered via MapLibre GL JS | Automatically uses OSM raster tiles if `NEXT_PUBLIC_MAPTILER_KEY` is unset |
| **Road Routing & ETA** | **OSRM** | `OSRM_BASE_URL` (dev: `router.project-osrm.org`) | Consented driving distance, duration ETA, and GeoJSON polyline | Browser OSRM + Haversine fallback (`directRouteFallback`) |
| **WebRTC STUN** | **Google & Cloudflare STUN** | `stun.l.google.com:19302`, `stun.cloudflare.com:3478` | Peer-to-peer NAT traversal for voice & video calls | Configurable via `NEXT_PUBLIC_WEBRTC_STUN_URLS` |
| **WebRTC TURN** | **Coturn** *(Optional Self-Hosted)* | `WEBRTC_TURN_URLS` + HMAC `WEBRTC_TURN_SECRET` | Cross-network media relay on strict NAT/cellular networks | Issues ephemeral HMAC credentials server-side |
| **Malware Scan** | **ClamAV** *(Optional Binary)* | `clamscan` (`VERIFICATION_SCAN_EXECUTABLE`) | Fail-closed upload scanning (`--alert-encrypted`, CVD age check) | Rejects/quarantines uploads (`503`) if scanner required & missing |
| **Device Location** | **W3C Geolocation API** | `navigator.geolocation` | Consented lawyer live GPS sharing & client meeting pin | Manual city/district/address always works without GPS |

---

## Database Schema & Security Model

- **22 Alembic Migrations (`services/api/alembic/versions/`):** `0001_baseline` through `0022_urgent_radius_range`.
- **Private Schema & RLS:** All application tables live in the private `wakeelnow` schema with Row-Level Security enabled and zero direct browser grants (`docs/database.md`).
- **Consistency & Concurrency Guards:**
  - `Idempotency-Key` header deduplication with canonical payload hashing.
  - Optimistic concurrency control (`version` integer checks returning `409 Conflict`).
  - Shared lawyer capacity locks (`FOR UPDATE`) preventing overlap between Planned Bookings and Emergency Requests.
  - `20 MiB` (`20,971,520 bytes`) upload caps enforced across UI, Next.js, FastAPI, Storage bucket, and DB checks.
- **Session & Transport Hardening:** `HttpOnly`, `SameSite=Lax`, HTTPS-`Secure` cookies (`@supabase/ssr`), strict `CORS_ORIGINS`, `sslmode=verify-full` PostgreSQL TLS, and sanitized RFC 9457 `application/problem+json` errors.

---

## Repository Structure

```text
NowWakeel/
├── Procfile                       # Heroku release (Alembic migrate) & web process
├── app.json                       # Heroku stack (heroku-24), buildpacks & env manifest
├── package.json                   # Root npm workspace (Node 24.x)
├── requirements.txt               # References services/api/requirements.txt
├── .env.example                   # Backend env template
├── scripts/
│   ├── heroku_start.py            # Launches FastAPI + Next.js and handles release migration
│   ├── dev-api.ps1                # Local Windows FastAPI dev server script
│   ├── bootstrap_verification_staff.py
│   └── configure_demo_lawyer.py
├── apps/web/                      # Next.js 16 frontend & BFF API routes
│   ├── src/app/                   # App Router pages (public, auth, client, lawyer, admin, api)
│   ├── src/components/            # Shared UI, workspace shell, branding, 3D legal art
│   ├── src/features/              # Emergency, non-emergency, cases, finance modules
│   ├── src/lib/                   # Auth helpers, API clients, catalog & verification libs
│   ├── src/proxy.ts               # Protected route session & identity verification guard
│   ├── public/                    # Brand icons, 3D legal WebP art, editorial imagery
│   └── tests/                     # Playwright E2E + Node unit tests
├── services/api/                  # FastAPI modular monolith backend
│   ├── app/main.py                # FastAPI factory, CORS, Server-Timing, cleanup loop
│   ├── app/core/                  # Auth verifier, config, DB pooling, problem JSON
│   ├── app/modules/               # identity, verification, catalog, non_emergency, emergency, cases, finance, admin
│   ├── alembic/                   # Alembic env & 22 migrations (0001 -> 0022)
│   ├── certs/supabase-ca.crt      # Supabase PostgreSQL CA certificate
│   ├── migrate_release.py         # Release-phase migration runner
│   └── tests/                     # Pytest backend tests
└── docs/                          # Architecture, ERD, API contracts, routes, QA & performance audits
```

---

## Environment Configuration

### Backend (`/.env` or Heroku Config Vars)

| Variable | Required | Purpose |
|---|---|---|
| `APP_ENVIRONMENT` | Yes | `production` or `development` |
| `DATABASE_URL` | Yes | Supabase PostgreSQL URI (`port 5432` session/direct mode) |
| `DATABASE_CA_FILE` | Optional | Path to CA PEM (`services/api/certs/supabase-ca.crt`) |
| `SUPABASE_URL` | Yes | `https://<ref>.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | `sb_publishable_...` key |
| `SUPABASE_STORAGE_SECRET` | For uploads | `sb_secret_...` key for private verification/case bucket |
| `CORS_ORIGINS` | Yes | JSON array of allowed origins (e.g. `["https://wakeelnow-68ee5580be98.herokuapp.com"]`) |
| `MAPTILER_GEOCODING_KEY` | Optional | Server-side MapTiler geocoding key |
| `OSRM_BASE_URL` | Optional | HTTPS OSRM routing service (`router.project-osrm.org` in dev) |
| `WEBRTC_TURN_URLS` / `WEBRTC_TURN_SECRET` | Optional | Self-hosted Coturn URLs & HMAC secret |
| `VERIFICATION_SCAN_EXECUTABLE` | Optional | Absolute path to `clamscan` |
| `PLANNED_PREPAYMENT_REQUIRED` | Optional | `false` (default) or `true` |

### Web (`apps/web/.env.local` or Heroku Config Vars)

| Variable | Required | Purpose |
|---|---|---|
| `SUPABASE_URL` | Yes | Same Supabase HTTPS project origin |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key |
| `WAKEELNOW_SITE_ORIGIN` | Prod | Exact public HTTPS origin (`https://wakeelnow-68ee5580be98.herokuapp.com`) |
| `NEXT_PUBLIC_MAPTILER_KEY` | Optional | Origin-restricted MapTiler browser key |
| `NEXT_PUBLIC_WEBRTC_STUN_URLS` | Optional | Comma-separated STUN URLs |
| `NODE_OPTIONS` | Recommended | `--max-old-space-size=512` on Heroku `Standard-2X` dynos |

---

## Local Setup & Verification

```bash
# 1. Install dependencies (Node.js 24 LTS & Python 3.12+)
npm ci
python -m venv .venv
source .venv/bin/activate   # Windows: .\.venv\Scripts\Activate.ps1
pip install -r services/api/requirements-dev.txt

# 2. Apply migrations (from services/api/)
cd services/api
alembic -x approved_target=HOST:PORT/DATABASE upgrade head

# 3. Start API & Web (in separate terminals)
cd services/api && uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 --reload
npm run dev --workspace apps/web

# 4. Run verification checks
cd services/api && pytest -q
npm --prefix apps/web run typecheck
npm --prefix apps/web run lint
npm --prefix apps/web run test:unit
npm --prefix apps/web run build
```

---

## Heroku Deployment

Configured out of the box for **Heroku (`heroku-24`)** via `app.json`, `Procfile`, and `scripts/heroku_start.py`:

1. Set buildpacks in order: `heroku/nodejs` followed by `heroku/python`.
2. `Procfile` runs `release: python scripts/heroku_start.py migrate` before starting `web: python scripts/heroku_start.py`.
3. Add `https://<your-app>.herokuapp.com/auth/callback` to Supabase Auth Redirect URLs and set `WAKEELNOW_SITE_ORIGIN` + `CORS_ORIGINS` to your Heroku HTTPS origin.

---

## Team

| Name | GitHub / Commit Identity | Role & Contributions |
|---|---|---|
| **Nouman Sajid** | `@nouman-io` (`alfa546`) | Backend architecture, FastAPI modules, PostgreSQL/Alembic schema, Auth/Storage/Realtime integrations, Emergency & Planned workflows, Heroku deployment & performance tuning |
| **Muhammad Talha** | `Md. Talha` | Product Engineering, System Design & Frontend Architecture — Frontend UI/UX polish, WakeelNow branding & 3D legal artwork, portal workflows, responsive styling & visual audit |
