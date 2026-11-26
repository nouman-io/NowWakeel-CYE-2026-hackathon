# WakeelNow V6

WakeelNow V6 has a working Next.js and FastAPI foundation with public, account, client, lawyer and admin route shells. See the [architecture](docs/architecture.md), [route registry](docs/routes.md), [API contracts](docs/api-contracts.md) and [implementation status](docs/status.md).

## Install

Use Node.js 24 LTS with npm and Python 3.14. Next.js 16 requires Node.js 20.9 or newer. [Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation)

From the workspace root in PowerShell:

~~~powershell
npm.cmd ci
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r services/api/requirements-dev.txt
npm.cmd exec --workspace apps/web -- playwright install chromium
~~~

Copy `.env.example` to `.env` for backend overrides. Copy `apps/web/.env.example` to `apps/web/.env.local` for web overrides. Defaults support offline startup. Keep real values in ignored environment files or environment variables.

| Variable | Scope | Purpose |
|---|---|---|
| DATABASE_URL | API/Alembic | Approved PostgreSQL URI using Psycopg 3, optional for offline startup |
| DATABASE_CA_FILE | API/Alembic | Optional PEM CA when the OS trust store cannot verify the project |
| DATABASE_CONNECT_TIMEOUT | API/Alembic | Connect and application pool checkout timeout in seconds, default 5 |
| DATABASE_STATEMENT_TIMEOUT_MS | API/Alembic | PostgreSQL statement timeout, default 3000 |
| SUPABASE_URL | API | HTTPS project origin, required if a publishable key is supplied |
| SUPABASE_PUBLISHABLE_KEY | API | Supabase publishable key, required if a project origin is supplied |
| CORS_ORIGINS | API | JSON list of exact trusted web origins, default localhost port 3000 |
| NEXT_PUBLIC_API_ORIGIN | Web | Public API origin, default localhost port 8000 |

Database connections require certificate and hostname verification. Prefer direct or session-mode connections for this foundation and verify compatibility with the intended target. Configure TLS through `DATABASE_CA_FILE` or the OS trust store. The web receives only its public API origin.

## Start

Start the API and web in separate terminals from the workspace root:

~~~powershell
.\scripts\dev-api.ps1
~~~

~~~powershell
npm.cmd run dev --workspace apps/web
~~~

Visit [the local web app](http://localhost:3000) and select **Check API connection**. The browser calls `GET /api/v1/health`. Health returns 200 when the API is running. `GET /api/v1/ready` executes `SELECT 1` and returns a sanitized 503 when PostgreSQL is unavailable.

Client signup, sign-in, recovery and profile completion are wired to Supabase Auth and FastAPI. In the ignored `apps/web/.env.local`, configure server-side `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for the same development project as FastAPI. Set `WAKEELNOW_SITE_ORIGIN` to the exact frontend origin and optionally set `WAKEELNOW_INTERNAL_API_ORIGIN` to the backend origin used only by Next.js.

For localhost Auth use Site URL `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the redirect allowlist. Keep email confirmation enabled. Use an authorized test inbox to exercise signup, confirmation, sign-in, profile completion, the dashboard, refresh, logout and password recovery. Signed-in business shells still use sample forms while their integrations are pending. Ensure deployment proxy logs omit callback query strings and authentication headers.

Run the read-only integration tests from `services/api` with `WAKEELNOW_TEST_DEV_RLS=1` and the approved development DSN. These verify migrations and permissions without creating accounts or sending email.

## Lawyer verification

Use `/auth/signup/lawyer` for registration or its sign-in link for an existing verified applicant. The application lives at `/lawyer/onboarding`. Administrators and reviewers use `/admin/verifications`.

Use the private `wakeelnow-verification` Storage bucket in the approved development project. Set the Supabase dashboard limit to 20 MB, which corresponds to 20 MiB (20,971,520 bytes), and allow exactly `application/pdf`, `image/jpeg` and `image/png`. FastAPI, PostgreSQL and the web upload form enforce the same file limit. The upload intent and content endpoints return HTTP 413 with code `DOCUMENT_TOO_LARGE` above that limit. Keep evidence access behind FastAPI and leave browser Storage object policies absent.

In the ignored root `.env`, set `SUPABASE_STORAGE_SECRET` to a secret API key from the same project's **Settings → API Keys** and set `VERIFICATION_SCAN_EXECUTABLE` to the absolute path of ClamAV's `clamscan`. If ClamAV uses a custom database directory, set `VERIFICATION_SCAN_DATABASE_DIR` to that directory. Install the official ClamAV signature databases with `freshclam`, keep them refreshed regularly, and restart FastAPI when changing environment settings. The upload requires a successful scan with a current database and rejects detections, encrypted content flagged by ClamAV, and scan limit alerts. FastAPI also verifies the document format before writing the object. Keep the key in the backend environment. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys) · [ClamAV signature updates](https://docs.clamav.net/manual/Usage/SignatureManagement.html)

Refresh the portable installation on the current Windows development machine with this PowerShell command from the repo root.

```powershell
& .\.tools\clamav-1.5.5.win.x64\freshclam.exe "--config-file=$PWD\.tools\clamav-1.5.5.win.x64\wakeel-freshclam.conf"
```

Use `scripts/bootstrap_verification_staff.py --help` with the workspace virtual environment for operator-only grants to explicit verified dev accounts. A bootstrap records the requested role, named operator, reason and time. Only use an account designated for that role.

With the dev integration flag, verification tests exercise synthetic applications against PostgreSQL in rolled-back transactions using an in-memory evidence double. They do not send emails or write objects to Supabase Storage.

## Legal catalog and planned availability

Browse `/practice-areas` and `/lawyers`. Approved lawyers with active professional access can manage offerings and published PKR fees at `/lawyer/services` and dated availability at `/lawyer/calendar`. Clients can confirm a manual brief before searching through `/client/non-emergency/intake`. Dated windows are displayed in Pakistan time and do not reserve an appointment.

Set `WAKEELNOW_TEST_CATALOG_LIVE=1` when running Playwright to verify public reads from the approved development database. With no eligible published offerings, the directory reports an empty result.

## Non-Emergency booking

Confirm a planned brief, choose an eligible lawyer and published service, and pick an appointment in Pakistan time. Review the quote before submitting. The selected lawyer responds at `/lawyer/requests` and the client tracks the request at `/client/bookings`. Submission holds capacity for up to 30 minutes. A proposed alternative is held for up to 15 minutes within the original response deadline. Cancellation before the appointment releases capacity.

`PLANNED_PREPAYMENT_REQUIRED` defaults to `false` for this development slice. When enabled, accepted bookings remain unpaid and block case handoff. The handoff is an API contract for Chunk 8. Payments remain in Chunk 9.

Set `WAKEELNOW_BOOKING_TEST_DSN` to a blank local PostgreSQL database named `wakeelnow_booking_test` on `127.0.0.1` to run the booking database tests. The fixture initializes its own schemas. Booking mutations use rolled-back transactions and synthetic participants are confined to this disposable database.

## Emergency legal assistance

The client entry is `/client/emergency/start` and the selected lawyer receives the request at `/lawyer/urgent`. Lawyers opt in to specific categories and modes, and the visible inbox renews their short-lived heartbeat. Clients can provide a manual city or district. On-site coordination adds a consented address and optional browser coordinates.

Authorized Supabase Realtime broadcasts contain only a refresh signal. Next.js relays the subscribed user's private topic using the server-side session. Pages also refresh FastAPI state after reconnecting or becoming visible. Requests have a three-minute response window.

Live capabilities still require geocoding and routing APIs, a map tile provider, a phone session provider, and a video room and token provider. Continuous tracking also requires an explicitly consented position feed and a retention policy. The development UI reports these capabilities as unavailable.

## Verify

~~~powershell
Push-Location services/api
..\..\.venv\Scripts\python.exe -m pytest -q
Pop-Location
npm.cmd run lint --workspace apps/web
npm.cmd run typecheck --workspace apps/web
npm.cmd run build --workspace apps/web
npm.cmd run test:e2e --workspace apps/web
~~~

Playwright starts dedicated loopback ports for the API and web. Set `WAKEELNOW_BROWSER_CHANNEL=chrome` to use an installed Chrome instead of Playwright Chromium. Set `WAKEELNOW_TEST_PYTHON` only for a different Python environment.

## Review and apply the baseline

From `services/api`, inspect the single head and generate SQL without contacting a database:

~~~powershell
..\..\.venv\Scripts\python.exe -m alembic heads
..\..\.venv\Scripts\python.exe -m alembic upgrade head --sql
~~~

Verify the approved isolated target's host, database, role and existing schemas with read-only PostgreSQL inspection first. Check that the `wakeelnow` schema and the application version table do not already belong to another install. Review the generated SQL before running the online command. Use a migration role and verified direct/session connection:

~~~powershell
..\..\.venv\Scripts\python.exe -m alembic -x approved_target=HOST:PORT/DATABASE upgrade head
..\..\.venv\Scripts\python.exe -m alembic -x approved_target=HOST:PORT/DATABASE current
~~~

The online command checks the configured target and current database and lists visible schemas. The baseline creates an empty private schema and an Alembic version table and revokes public version-table access. It creates no business data and does not alter Supabase-managed schemas. Baseline rollback requires a reviewed forward migration.

Live Auth, verification, planned booking, urgent requests and payments belong to later chunks.
