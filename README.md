# WakeelNow V6

**Legal access, reimagined for Pakistan.**  
WakeelNow V6 is a full-stack legal assistance marketplace connecting clients with Bar-verified advocates across Pakistan for **Planned Consultations**, **Real-Time Emergency Legal Dispatch**, and **Private Case Workspaces**.

Built with a **Next.js 16** frontend and a **FastAPI** modular-monolith backend backed by **Supabase** (PostgreSQL, Auth, Storage, Realtime), **MapLibre GL**, **MapTiler / OpenStreetMap / OSRM**, and native **WebRTC** voice/video calling.

---

## Table of Contents

1. [Core Capabilities](#core-capabilities)
2. [System Architecture](#system-architecture)
3. [A–Z Technology Stack](#a–z-technology-stack)
4. [External APIs, Providers & Integrations (Where Everything Comes From)](#external-apis-providers--integrations-where-everything-comes-from)
5. [Application Portals & Routes](#application-portals--routes)
6. [Database Schema & Security Model](#database-schema--security-model)
7. [Repository Structure](#repository-structure)
8. [Environment Configuration](#environment-configuration)
9. [Local Setup & Verification](#local-setup--verification)
10. [Heroku Deployment](#heroku-deployment)

---

## Core Capabilities

- **Client Choice First:** No opaque auto-assignment. Clients browse published advocate profiles, transparent PKR fees, and ratings, then explicitly select the advocate they want to contact.
- **38 Canonical Practice Areas (Multilingual Search):** Covers Family Law, Criminal Law, Property & Real Estate, Cyber Law, Corporate Law, Tax Law, NAB & Anti-Corruption, Constitutional Law, and 30 more areas with **English, Urdu script, and Roman-Urdu aliases** (`services/api/app/modules/catalog/taxonomy.py`).
- **Planned Legal Consultations:** Structured intake brief, eligible advocate search, dated availability windows in `Asia/Karachi` time, conflict-free capacity holds (serialized on lawyer capacity locks), reschedule proposals, acceptance, and case handoff.
- **Emergency Legal Assistance (Real-Time Dispatch):**
  - **8 Urgent Categories:** Police & Arrest, Property & Eviction, Family Safety & Protection, Court Deadlines, Accident & Liability, Business & Regulatory, Cybercrime & Digital Threats, and Other Urgent Matters.
  - **Live Radar & Broadcast Dispatch:** InDrive-style emergency broadcast with configurable radius (`5–400 km`), live online lawyer pins, and advocate accept / counter-offer workflow.
  - **Consented Live Location & Routing:** On-site cases support revocable meeting consent, live lawyer GPS sharing (auto-expiring after 90s without fresh samples), and road ETA/geometry via OSRM.
  - **In-App Voice & Video Calls:** Peer-to-peer WebRTC calls with DB-authorized signaling, incoming call inbox, and optional HMAC-authenticated Coturn TURN relay support.
- **Private Case Workspace:** Participant-scoped case summaries, activity timelines, cursor-paginated idempotent messaging with read receipts, private document sharing, case completion acknowledgment, client reviews, and dispute handling.
- **Verification & Governance:**
  - **Advocate Onboarding:** Multi-step credential dossier, Bar Council enrollment claims, private evidence upload (PDF/JPEG/PNG up to 20 MiB), and reviewer claim/decision workflow with full audit logs.
  - **Client Identity Verification:** Profile completion, terms consent, and CNIC review queue before protected booking access.
  - **Admin Operations:** Account/booking restrictions, role grants, review moderation, support/dispute queues, operations overview, and audit trails.
- **Demo Finance Ledger (Development Mode):** Integer PKR minor-unit ledger with configurable commission (`500 bps` default), cumulative-rounding refund reversals, and simulated receipts (`DEMO — NO REAL MONEY`).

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

### Runtime Topology
- **Single-Dyno Mode (`WAKEELNOW_HEROKU_ROLE=all`, default):** `scripts/heroku_start.py` boots Uvicorn (`127.0.0.1:8000`), polls `/api/v1/health`, and launches Next.js (`0.0.0.0:$PORT`) so frontend and backend run cleanly under one origin.
- **Split-Process Mode (`web` / `api`):** Supported via `WAKEELNOW_HEROKU_ROLE` and `WAKEELNOW_INTERNAL_API_ORIGIN` / `NEXT_PUBLIC_API_ORIGIN`.
- **Observability:** Every API response attaches `X-Request-Id` and `Server-Timing` (`api;dur=..., auth;dur=...`), and Next.js proxy attaches `session;dur=...` and `identity;dur=...`.

---

## A–Z Technology Stack

| Layer | Technology / Package | Version / Spec | Purpose in WakeelNow |
|---|---|---|---|
| **Frontend Framework** | Next.js (App Router, Turbopack) | `16.1.0` | SSR, static public routes, API proxy handlers, Server Actions |
| **UI Library & Language** | React & TypeScript | React `19.2.0`, TS `5.9` | Strongly typed client/server UI components |
| **Styling & Visuals** | CSS Modules + Global CSS (`styles.css`) | Custom | Editorial & workspace UI, custom SVG brand marks, 3D WebP legal artwork |
| **Interactive Maps** | MapLibre GL JS (`maplibre-gl`) | `6.19.0` | Vector/raster maps, radius polygons, live pins, road polylines + `/api/map-worker` |
| **Browser Real-Time** | Server-Sent Events (SSE) + WebRTC | Native Browser APIs | Live dispatch/case invalidations & peer-to-peer voice/video |
| **Backend Framework** | FastAPI + Uvicorn | FastAPI `>=0.115`, Uvicorn `>=0.34` | Modular REST API (`/api/v1`), OpenAPI schema, lifespan cleanup loops |
| **Validation & Config** | Pydantic & `pydantic-settings` | `>=2.8` | Strict payload validation (`extra="forbid"`), fail-closed env settings |
| **Database ORM & Driver** | SQLAlchemy + Psycopg 3 (`psycopg[binary]`) | SQLAlchemy `2.0`, Psycopg `3.2+` | Connection pooling, parameterized SQL, transactional locks |
| **Migrations** | Alembic | `>=1.15` | 22 versioned schema migrations (`0001_baseline` → `0022_urgent_radius_range`) |
| **Auth Client & JWT** | `@supabase/ssr`, `@supabase/supabase-js`, `PyJWT` | `0.12.7`, `2.119.2`, `2.10+` | HttpOnly session cookies, OAuth callback, JWT claim inspection |
| **HTTP Client** | `httpx` | `>=0.28` | Outbound calls to Supabase Auth/Storage, MapTiler, and OSRM |
| **Document & Media Inspection** | `Pillow` (`>=13.0`) & `pypdf` (`>=6.10`) | Latest | Strict image/PDF header & pixel validation, JPEG profile picture normalization |
| **Malware Scanning** | ClamAV (`clamscan` / `freshclam`) | Optional (`1.5.5` tested) | Fail-closed virus scan on verification & case uploads when configured |
| **Testing & QA** | Playwright (`1.56`), Pytest (`8+`), Node Test, ESLint `9` | Full stack | E2E browser tests, backend unit/integration tests, typegen, lint |
| **Deployment** | Heroku (`heroku-24` Cedar) | Node.js `24.x` + Python | `Procfile` release migration + unified `scripts/heroku_start.py` launcher |

---

## External APIs, Providers & Integrations (Where Everything Comes From)

Every external API, third-party service, and browser/OS capability used in the codebase is listed below with its exact source and fallback behavior:

| Service / API | Provider / Source | Endpoint / Protocol | Purpose | Fallback / Notes |
|---|---|---|---|---|
| **Authentication & OAuth** | **Supabase Auth** | `https://<ref>.supabase.co/auth/v1` (`/user`, OAuth PKCE callback) | Signup, email verification, Google Sign-In, login, password recovery, token verification | Required for signed-in portals (`services/api/app/core/auth.py`, `apps/web/src/lib/auth/`) |
| **Managed PostgreSQL** | **Supabase PostgreSQL** | `aws-1-ap-southeast-1.pooler.supabase.com:5432` (TLS `verify-full`) | Primary relational database (`wakeelnow` private schema, 49+ tables, RLS) | Custom CA supported via `services/api/certs/supabase-ca.crt` |
| **Private File Storage** | **Supabase Storage** | `https://<ref>.supabase.co/storage/v1` (Bucket: `wakeelnow-verification`) | Private lawyer verification evidence & case documents (PDF/JPEG/PNG up to 20 MiB) | Server-only access via `SUPABASE_STORAGE_SECRET`; no public bucket grants |
| **Realtime Invalidation** | **Supabase Realtime** | `realtime.send(...)` → Private topic `wakeelnow:urgent:<auth.uid>` | Real-time `refresh`, `position`, `call`, and `case` push invalidations | Bridged via Next.js SSE (`/api/urgent-events`); resilient polling fallback if disconnected |
| **Forward & Reverse Geocoding** | **MapTiler Geocoding API** *(Primary)* | `https://api.maptiler.com/geocoding/{query}.json` (`country=pk`) | Address search & reverse coordinate lookup on Emergency on-site intake | Falls back to **OpenStreetMap Nominatim** if server/browser MapTiler key is absent |
| **Fallback Geocoding** | **OpenStreetMap Nominatim** *(Fallback)* | `https://nominatim.openstreetmap.org/search` & `/reverse` (`countrycodes=pk`) | Client-side address/reverse lookup when MapTiler is unconfigured | Automatic fallback in `apps/web/src/features/emergency/locations.ts` |
| **Map Tiles & Rendering** | **MapTiler** *(Primary)* / **OpenStreetMap** *(Fallback)* | MapTiler style JSON or `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Interactive MapLibre GL map display, coverage radius, and live tracking | Uses OSM raster tiles automatically when `NEXT_PUBLIC_MAPTILER_KEY` is unset |
| **Road Routing & ETA** | **OSRM (Open Source Routing Machine)** | `OSRM_BASE_URL` (Dev default: `https://router.project-osrm.org/route/v1/driving/...`) | Driving distance, duration ETA, and GeoJSON `LineString` geometry | Disabled in production unless custom `OSRM_BASE_URL` is set; browser OSRM + Haversine fallback available |
| **WebRTC ICE / STUN** | **Google STUN & Cloudflare STUN** | `stun:stun.l.google.com:19302` (`stun1`, `stun2`), `stun:stun.cloudflare.com:3478` | Peer-to-peer NAT discovery for emergency voice & video calls | Configurable via `NEXT_PUBLIC_WEBRTC_STUN_URLS` |
| **WebRTC TURN Relay** | **Coturn** *(Optional Self-Hosted)* | `WEBRTC_TURN_URLS` (`turn:` / `turns:`) + HMAC `WEBRTC_TURN_SECRET` | Cross-network media relay for restrictive NAT/mobile networks | Generates ephemeral HMAC credentials on `/api/v1/emergency/calls` |
| **Malware Scanning** | **ClamAV** *(Optional Local/Host Binary)* | `clamscan` CLI (`VERIFICATION_SCAN_EXECUTABLE`) | Fail-closed scanning of uploaded documents (`--alert-encrypted`, CVD age check) | Keeps document quarantined/unavailable when unconfigured (`503`) |
| **Device Location** | **W3C Browser Geolocation API** | `navigator.geolocation.getCurrentPosition` | Explicit, user-consented lawyer live GPS sharing & client meeting pin | Manual city/district/address entry always works without GPS |

---

## Application Portals & Routes

- **Public Website (`/`):** Homepage (`/`), How It Works (`/how-it-works`), Practice Areas (`/practice-areas`), Public Lawyer Directory (`/lawyers`, `/lawyers/[id]`), Urgent Safety Guidance (`/urgent-help`), Fees (`/fees`), Verification Standards (`/verification`), Help (`/help`), Contact (`/contact`), Legal Pages (`/legal/[slug]`).
- **Authentication (`/auth/*`):** Role-aware Signup (`/auth/signup`, `/auth/signup/client`, `/auth/signup/lawyer`), Login (`/auth/login`), Email Verification (`/auth/verify`), Password Recovery (`/auth/recover`), OAuth Callback (`/auth/callback`), Profile & CNIC Completion (`/auth/complete-profile`).
- **Client Portal (`/client/*`):** Dashboard (`/client/dashboard`), Planned Flow (`/client/non-emergency/start` → `intake` → `lawyers` → `appointment` → `review` → `requests/[id]`), Bookings (`/client/bookings`), Emergency Flow (`/client/emergency/start` → `details` → `location` → `available-lawyers` → `lawyers/[id]` → `requests/[id]` → `tracking`), Case Workspace (`/client/cases`, `[id]`, `messages`, `documents`, `feedback`), Payments (`/client/payments`), Profile & Settings.
- **Lawyer Portal (`/lawyer/*`):** Onboarding (`/lawyer/onboarding`), Verification Status (`/lawyer/verification`), Dashboard (`/lawyer/dashboard`), Services & PKR Fees (`/lawyer/services`), Availability Calendar (`/lawyer/calendar`), Planned Requests (`/lawyer/requests`), Urgent Driver Console (`/lawyer/urgent`, `[id]`), Cases (`/lawyer/cases`), Earnings (`/lawyer/earnings`), Profile & Settings.
- **Admin / Reviewer Portal (`/admin/*`):** Dashboard (`/admin/dashboard`), Advocate Verification Queue (`/admin/verifications`), Client CNIC Queue (`/admin/client-verifications`), User & Restriction Controls (`/admin/users`), Booking & Urgent Operations (`/admin/operations`), Payments & Refunds (`/admin/payments`), Support & Disputes (`/admin/support`, `/admin/disputes`), Catalog, Content, Settings, Metrics, and Audit Logs (`/admin/audit`).

*(Internal BFF & proxy endpoints live under `apps/web/src/app/api/*`, including `/api/v1/[...path]`, `/api/urgent-events`, `/api/emergency-dispatch/[operation]`, `/api/emergency-locations/[operation]`, `/api/emergency-calls/[id]/[[...operation]]`, `/api/case-workspace/[[...path]]`, `/api/profile-picture`, and `/api/map-worker`.)*

---

## Database Schema & Security Model

- **22 Sequential Alembic Migrations (`services/api/alembic/versions/`):** `0001_baseline` through `0022_urgent_radius_range` managing the private `wakeelnow` PostgreSQL schema (49+ tables).
- **Zero Browser Table Grants:** All `wakeelnow.*` tables enable Row-Level Security (RLS) with no direct browser `SELECT`/`INSERT`/`UPDATE`/`DELETE` grants — FastAPI owns every business read/write.
- **Concurrency & Data Integrity:**
  - `Idempotency-Key` request deduplication with canonical request hashing.
  - Optimistic concurrency control (`version` integer checks returning `409 Conflict` on stale updates).
  - Serialized lawyer capacity locks (`FOR UPDATE`) shared across Planned Bookings and Emergency Requests to prevent double-booking.
  - Strict `20 MiB` (`20,971,520 bytes`) upload enforcement across frontend forms, Next.js `proxyClientMaxBodySize`, FastAPI validators, Supabase Storage bucket rules, and PostgreSQL check constraints.
- **TLS & Session Security:** `sslmode=verify-full` PostgreSQL connections, `HttpOnly` + `SameSite=Lax` + HTTPS-`Secure` session cookies, strict `CORS_ORIGINS` validation, and sanitized RFC 9457 `application/problem+json` errors.

---

## Repository Structure

```text
NowWakeel/
├── Procfile                       # Heroku release (alembic migrate) & web process
├── app.json                       # Heroku buildpacks (nodejs + python) & env manifest
├── package.json                   # Root npm workspace configuration (Node 24.x)
├── requirements.txt               # Points to services/api/requirements.txt
├── .env.example                   # Backend environment template
├── scripts/
│   ├── heroku_start.py            # Unified Heroku runner (uvicorn + Next.js + migrations)
│   ├── dev-api.ps1                # Local Windows PowerShell FastAPI dev launcher
│   ├── bootstrap_verification_staff.py
│   └── configure_demo_lawyer.py
├── apps/web/                      # Next.js 16 frontend & BFF API handlers
│   ├── src/app/                   # App Router pages, layouts, and /api/* routes
│   ├── src/components/            # Shared UI, workspace shell, branding, legal artwork
│   ├── src/features/              # Emergency, non-emergency, cases, finance modules
│   ├── src/lib/                   # Auth helpers, API clients, catalog & verification libs
│   ├── src/proxy.ts               # Protected route session & identity guard
│   ├── public/                    # Brand assets, 3D legal WebP art, editorial imagery
│   └── tests/                     # Playwright E2E + Node unit tests
├── services/api/                  # FastAPI modular monolith backend
│   ├── app/main.py                # FastAPI app factory, CORS, timing middleware, cleanup loop
│   ├── app/core/                  # Auth verifier, config settings, DB pooling, problem JSON
│   ├── app/modules/               # identity, verification, catalog, non_emergency, emergency, cases, finance, admin
│   ├── alembic/                   # Alembic env & 22 migrations (0001 -> 0022)
│   ├── certs/supabase-ca.crt      # Supabase PostgreSQL root CA certificate
│   ├── migrate_release.py         # Release-phase migration runner with pool-retry handling
│   └── tests/                     # Pytest backend regression & performance tests
└── docs/                          # Architecture, ERD, API contracts, routes, QA & performance audits
```

---

## Environment Configuration

### Backend (`/.env` or Heroku Config Vars)

| Variable | Required | Default / Example | Purpose |
|---|---|---|---|
| `APP_ENVIRONMENT` | Yes | `production` / `development` | Enables/disables dev-only demo features and public OSRM |
| `DATABASE_URL` | Yes | `postgresql://postgres.<ref>:...@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres` | Supabase PostgreSQL DSN (session/direct mode) |
| `DATABASE_CA_FILE` | Optional | `services/api/certs/supabase-ca.crt` | Root CA file for PostgreSQL `verify-full` TLS |
| `DATABASE_CONNECT_TIMEOUT` | Optional | `5` | DB connect and pool checkout timeout (seconds) |
| `DATABASE_STATEMENT_TIMEOUT_MS` | Optional | `3000` | Per-statement PostgreSQL timeout (ms) |
| `SUPABASE_URL` | Yes | `https://<ref>.supabase.co` | Supabase HTTPS project origin |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | `sb_publishable_...` | Supabase publishable API key |
| `SUPABASE_STORAGE_SECRET` | For uploads | `sb_secret_...` | Server-only key for private Storage bucket |
| `CORS_ORIGINS` | Yes | `["https://wakeelnow.herokuapp.com"]` | Explicit trusted frontend origins |
| `MAPTILER_GEOCODING_KEY` | Optional | — | Server-side MapTiler geocoding key |
| `OSRM_BASE_URL` | Optional | `https://router.project-osrm.org` *(dev only)* | HTTPS OSRM road routing endpoint |
| `WEBRTC_TURN_URLS` / `WEBRTC_TURN_SECRET` | Optional | — | Coturn relay URLs and shared HMAC secret |
| `VERIFICATION_SCAN_EXECUTABLE` | Optional | `/path/to/clamscan` | ClamAV binary for document scanning |
| `VERIFICATION_SCAN_DATABASE_DIR` | Optional | — | Custom ClamAV CVD database directory |
| `PLANNED_PREPAYMENT_REQUIRED` | Optional | `false` | Require payment capture before planned case activation |
| `DEMO_LAWYERS_ENABLED` / `DEMO_PAYMENTS_ENABLED` | Dev only | `false` | Enable hackathon demo lawyer/finance simulator |

### Web (`apps/web/.env.local` or Heroku Config Vars)

| Variable | Required | Purpose |
|---|---|---|
| `SUPABASE_URL` | Yes | Same Supabase HTTPS project origin |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key |
| `WAKEELNOW_SITE_ORIGIN` | Prod | Exact public HTTPS origin (e.g., `https://wakeelnow.herokuapp.com`) |
| `WAKEELNOW_INTERNAL_API_ORIGIN` | Optional | Loopback FastAPI origin (`http://127.0.0.1:8000` auto-set in single-dyno mode) |
| `NEXT_PUBLIC_API_ORIGIN` | Split deploy | Public API origin when frontend and backend are hosted separately |
| `NEXT_PUBLIC_MAPTILER_KEY` | Optional | Origin-restricted browser MapTiler key (falls back to OSM tiles if unset) |
| `NEXT_PUBLIC_WEBRTC_STUN_URLS` | Optional | Comma-separated STUN servers (defaults to Google + Cloudflare STUN) |
| `NODE_OPTIONS` | Recommended | e.g., `--max-old-space-size=512` on `Standard-2X` dynos |

---

## Local Setup & Verification

### 1. Install Dependencies
Requires **Node.js 24 LTS** (or `>=20.9`) and **Python 3.12+**:

```bash
npm ci
python -m venv .venv
source .venv/bin/activate   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r services/api/requirements-dev.txt
```

### 2. Run Database Migrations
From `services/api/`:

```bash
alembic heads
alembic -x approved_target=HOST:PORT/DATABASE upgrade head
```

### 3. Run Locally (2 Terminals)

```bash
# Terminal 1 — FastAPI Backend
cd services/api && uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — Next.js Frontend
npm run dev --workspace apps/web
```

### 4. Verify Checks & Production Build

```bash
# Backend tests
cd services/api && pytest -q

# Frontend checks & build
npm --prefix apps/web run typecheck
npm --prefix apps/web run lint
npm --prefix apps/web run test:unit
npm --prefix apps/web run build
```

---

## Heroku Deployment

The repository ships ready for **Heroku (`heroku-24` stack)** using `app.json`, `Procfile`, and `scripts/heroku_start.py`:

1. **Buildpacks (in order):**
   - `heroku/nodejs`
   - `heroku/python`
2. **Release & Web Processes (`Procfile`):**
   - `release: python scripts/heroku_start.py migrate` *(runs Alembic migrations before dyno rollout)*
   - `web: python scripts/heroku_start.py` *(starts FastAPI + Next.js in one dyno with health probe wait)*
3. **Recommended Hackathon Config:**
   - Use **`Standard-2X`** (1 GB RAM, no sleep) with `NODE_OPTIONS=--max-old-space-size=512`.
   - Keep `DATABASE_URL` on Supabase session/direct mode (`port 5432`) unless `MIGRATION_DATABASE_URL` is separated.
   - Ensure `WAKEELNOW_SITE_ORIGIN` and `CORS_ORIGINS` match your exact `https://<app>.herokuapp.com` origin, and add `https://<app>.herokuapp.com/auth/callback` to Supabase Auth redirect URLs.
