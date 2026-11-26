# WakeelNow V6 implementation status

- The designated sample lawyer's development eligibility has been revoked through the audited operator command. Public discovery and matching now require eligible real lawyer records. The existing Auth identity and history are retained.
- Country and province use Pakistan and Punjab radio controls in the shared location picker. City and coverage use the Punjab city list, with existing saved values preserved.

### Client registration and profile details

- Verified clients can optionally save and edit a mobile number, district, province or territory, street address, postal code and the last four digits of their CNIC. The app uses these digits as a reference and performs no identity verification. The existing profile and terms requirements still govern onboarding.
- Migration `0016_client_profile_details` adds nullable columns to the existing private client profile table. The owner-scoped identity API reads and updates these fields. Omitting a field preserves it and submitting a blank optional field clears it.

**Chunk 10 final engineering and QA.** The local hackathon demo and controlled development workflows are available within the scope below. Public production launch remains blocked. Signed-in multi-user acceptance remains deferred.

### Final engineering and QA

- Connected the client dashboard to owned records and the admin operations page to read-only booking and Emergency summaries. Removed unsaved contact, support and settings forms and linked to available features. Broader admin metrics, general support ticketing and admin settings remain prototype shells.
- Regression tests cover normal client profile and terms completion, ownership of dashboard records, admin-only access, and the demo review visibility boundary. Demo reviews are hidden when development eligibility is disabled or revoked. The public OSRM router is disabled outside development. Pillow 13 replaced the vulnerable 12.3 release.
- Development remains on `0015_demo_lawyer`. All 49 WakeelNow application tables enable RLS and deny direct browser-role privileges. The hosted private Realtime subscription policy is present. The existing demo grant remains active. The hosted database has zero genuine professional approvals, demo payments and engagement reviews. QA used read-only hosted checks and disposable data for workflow writes.
- Live provider checks passed for MapTiler geocoding and style delivery, origin rejection, development OSRM, and private Storage bucket configuration. A local ClamAV scan passed. Earlier hosted Realtime and Storage adapter checks are recorded below. Final QA did not insert hosted bookings, reviews or simulated payments. Signed-in hosted media, upload/download and token-expiry walkthroughs remain deferred.
- The final backend run passed 130 tests with zero skips and one Starlette TestClient deprecation warning. Playwright passed all 37 tests, including both opt-in hosted catalog tests and basic layout and keyboard checks at 390, 1024 and 1440 pixels. ESLint, TypeScript and the Next.js production build passed. npm runtime audit and the Python requirements audit reported no known vulnerabilities after the upgrade. The browser bundle scan found none of the configured server-only credentials.
- Controlled development can show the catalog and demo workflows. A signed-in hosted demonstration still depends on normal client profile and terms completion and fresh lawyer presence for Emergency. Public launch requires genuine approval and end-to-end acceptance, production Supabase and Storage/ClamAV configuration, a permitted MapTiler origin, private production routing, operational monitoring and deployment-level abuse controls. Cross-network calls remain unverified without a configured TURN relay. See [manual acceptance and test commands](testing.md) and [provider configuration](integrations.md).

### Chunk 10 development demo lawyer

- The existing confirmed Supabase account `ali7talha7@gmail.com` has the effective development-only `lawyer` role and `lawyer:demo` capability. It is labeled **DEMO / TEST ACCOUNT** in the lawyer dashboard, catalog, Emergency results and service name. The account had no professional application or lawyer role before setup and remains professionally unverified. No credentials or verification evidence were created.
- The published Lahore Family Law demo consultation costs PKR 5,000 and lasts 30 minutes. The initial 30-day calendar has separate daily two-hour windows for phone, video and on-site appointments in Asia/Karachi. Emergency accepts the Family Safety & Protection category for these modes and still needs a fresh heartbeat from the signed-in lawyer inbox. No presence was seeded. Clients explicitly select the account and all normal capacity, consent, ownership and state checks apply.
- The planned workflow can use the demo account for booking, acceptance, simulated payment and case creation. The Emergency workflow can use it for targeted requests, acceptance or decline, case creation and optional demo payment. The existing admin retains the admin role. The designated client's Auth account exists and had no application client role at setup. Normal client profile and terms completion is still required before hosted booking.
- Applied `0015_demo_lawyer` to development project `pbvqgevojdidkrwtzxec` and verified readiness, live-backed directory visibility and price, 90 starting calendar windows, the grant audit record, and private grants on both new tables. Production configuration hid the demo account even with the flag set. The server requires development mode, `DEMO_LAWYERS_ENABLED=true`, and matching Supabase and database targets for the approved project.
- The disposable PostgreSQL suite passed 117 tests with 7 skipped. The demo flow exercised discovery, planned payment and case creation, targeted Emergency decline and acceptance, optional payment, role isolation and revocation. Playwright with Chrome passed 32 with 2 live-catalog tests skipped. TypeScript, ESLint and the production build passed. Hosted signed-in walkthroughs remain deferred.
- The reviewed operator tool `scripts/configure_demo_lawyer.py` enables or revokes the grant with `--operator` and `--reason`. Revocation removes demo visibility and the effective role and clears Emergency presence while preserving audit and engagement history. The local server setting can also disable demo access.

### Chunk 9 demo finance

- **DEMO — NO REAL MONEY.** Checkout uses the engagement snapshot, persists pending/success/failure/cancellation, and provides printable demo receipts, history and retries. The simulator requires `APP_ENVIRONMENT=development` and `DEMO_PAYMENTS_ENABLED=true`. Local development enables both and requires prepayment on newly created planned bookings. Existing booking terms are retained.
- Planned checkout happens after lawyer acceptance. Success verifies the internal demo prerequisite, checks the existing reservation and activates the paid booking transactionally. An eligible case opens only after activation. Emergency checkout is optional after the selected lawyer accepts. Payments never change Emergency acceptance, location or call permissions.
- The default 500 basis points are rounded half up to one PKR minor unit. PKR 5,000 yields PKR 250 platform share and PKR 4,750 simulated lawyer earnings. An append-only ledger records credits and cumulative-rounding refund reversals. Cancelled engagements may request a full remaining demo refund. Completed engagements may request partial refunds up to less than the full charge. Admins approve simulated adjustments with reasons.
- Completed engagements can receive one client review. Visible reviews contribute to profile and directory ratings. Admin operations cover transactions, the ledger, lawyer earnings, refunds, review moderation and reports, case disputes, restrictions and audit. No payout, escrow or bank/wallet operation is executed.
- Development Supabase project `pbvqgevojdidkrwtzxec` now runs `0014_demo_finance`. All seven new tables have RLS enabled and deny direct browser access. FastAPI readiness and the public lawyer directory returned HTTP 200. Unauthenticated payment history returned HTTP 401. Development has zero approved lawyers, demo payments and engagement reviews.
- The disposable PostgreSQL suite passed 115 tests with 7 skipped. Playwright passed 32 with 2 live-catalog tests skipped. TypeScript, ESLint and the production build passed. Manual signed-in finance, reviews and admin walkthroughs remain deferred.

### Chunk 8 case workspace

- A case is created transactionally from an active or completed Emergency request or an eligible planned engagement with verified payment or no payment requirement. The source IDs are individually unique. Existing cancellation and completion update case status, and only the assigned lawyer can close an active case directly. Migration preflight found zero eligible development engagements to backfill.
- Client and lawyer case lists, details, timelines, messages, documents and notifications use authenticated FastAPI data. Planned appointment times and status come from the source booking, and appointment actions remain on the existing booking pages.
- Messages use persisted read receipts, cursor pagination and per-sender idempotency. Notifications are owned by the recipient. Private Realtime sends case IDs and versions as invalidations only. On reconnect or polling, the app fetches authorized state from FastAPI.
- Case documents reuse the configured private Storage bucket under a case prefix and the existing fail-closed ClamAV pipeline for PDF, JPEG and PNG up to 20 MiB. Downloads are authenticated attachments checked against the recorded length and SHA-256 digest. The uploader can remove a document from an active case. Removal revokes download access and keeps an audit record and the private object for retention. Cancellation revokes document downloads and makes the workspace read-only.
- Disposable PostgreSQL tests passed 109 with 7 skipped, including participant access, unpaid booking protection, document authorization and scan rejection using a Storage adapter double, closure and cancellation. Playwright passed 31 with 2 live-catalog tests skipped. TypeScript, ESLint and the production build passed.
- Hosted checks verified API readiness, RLS on all five case tables and no browser read grants. Real ClamAV scanning and a private case-prefix PDF upload/download matched byte for byte. A separate hosted test delivered synthetic case invalidations through the signed-in SSE bridge after browser reload and denied a suspended session. These checks used generated input and no approved lawyer or live case data. Development currently has zero approved lawyers and zero cases.

### Phase 5 in-app calls

- Accepted Emergency PHONE and VIDEO request pages now offer the corresponding WebRTC media session. The requesting client and selected lawyer can ring, accept, reject and end. The client history and lawyer inbox display incoming calls. Connected status is based on WebRTC connection callbacks. Media stays in the browser peer connection, and the app has no recording path.
- Communication reads, session creation, accept/reject/end, connection reports, relay credentials and offer/answer/ICE exchange run through authenticated FastAPI endpoints. Existing private Supabase Broadcast topics receive only a versioned call invalidation. Two private PostgreSQL tables have RLS and no browser SELECT grants. Signals expire from API access after 90 seconds and are purged on terminal transition or the periodic cleanup.
- Development migration and readiness verified. The development database has zero approved lawyers. Local automated Chrome contexts exchanged actual audio and video RTP with generated tracks and test-harness signaling. This verifies local WebRTC transport. A hosted, signed-in WakeelNow call with real microphone and camera devices remains deferred.
- Disposable PostgreSQL suite passed 107 tests with 7 skipped. Playwright passed 30 with 2 skipped. TypeScript, ESLint and the production build passed. STUN is configured in local development. Self-hosted TURN is supported but no relay is configured. See [provider configuration](integrations.md).

### Phase 4 live GPS

- After acceptance, the client confirms live tracking and the selected lawyer explicitly starts a server-issued sharing session. The visible browser uses device GPS, captures accuracy and sample time, throttles uploads and suppresses repeated stationary updates. The server rejects stale fixes, replaced sharing sessions and unauthorized users.
- Private Realtime `position` signals carry only a request ID and version. Reconnects and foreground polling fetch current FastAPI state. A point disappears after 90 seconds without a fresh sample. The retention sweep clears expired coordinates and removes inactive sessions after five minutes while the API is running. Explicit stop, sign-out, revocation, cancellation and completion also clear tracked locations. If an unload or sign-out request cannot reach the server, the last point expires without further browser uploads.
- Two hosted browser sockets verified isolated `position` delivery and received the next signal after rejoining. Guest and cross-user joins were denied, the public channel received no private signal, and suspension denied a new join and stopped further signals. The probe used coordinate-free invalidations and removed its two disposable Auth identities. Development readiness returned HTTP 200 and RLS plus the absence of browser table and sequence grants were verified.
- The client and lawyer maps display the latest authorized timestamp and accuracy. OSRM estimates are based on consented coordinates and refresh on request or meaningful movement. MapTiler returned HTTP 200 from localhost, and OSRM returned a public-landmark road route of 1.3224 km in 332.2 seconds with geometry. Managed production routing and the separate backend geocoding key remain pending.
- Disposable PostgreSQL tests passed 103 with 7 skipped, including the GPS authorization, freshness, duplicate, cancellation and revocation checks plus Non-Emergency regression. Playwright passed 28 with 2 skipped. TypeScript, ESLint and the production build passed.

### Phase 3 maps and routing

- The Emergency on-site intake provides interactive MapTiler tiles, forward and reverse lookup, an optional device-location pin and editable city, district and meeting address. Phone and video intake continue to use service-area fields. The client request and tracking pages and the selected lawyer's request detail display the authorized meeting point and any fresh, explicitly shared lawyer position.
- Only the selected lawyer may share a position for an accepted on-site request. The API withholds it from unrelated accounts and after 90 seconds, and clears it when the lawyer stops sharing, the client revokes meeting consent or assistance ends. Both participant consent flags and two actual coordinates are required before sending a route request to OSRM. No coordinates are inferred from service coverage.
- A localhost Chrome probe rendered the MapTiler map and returned HTTP 200 for forward and reverse public-landmark geocoding. MapTiler denied the browser key at `http://127.0.0.1:3000` and from the server. The browser can geocode from its allowed origin after the authenticated API reports that its server key is missing. For server geocoding, configure `MAPTILER_GEOCODING_KEY`.
- `OSRM_BASE_URL` points to the requested public demo for development. A public-landmark route returned road geometry, 1.3224 km and 332.2 seconds. A managed or self-hosted OSRM endpoint remains a production prerequisite. The signed-in multi-user walkthrough is deferred.
- The disposable PostgreSQL suite passed 103 backend tests with 7 skipped, including provider parsing and failure handling, private position authorization, stale locations and Non-Emergency regressions. Playwright passed 27 tests with 2 live catalog checks skipped. TypeScript, ESLint and production build passed.

### Phase 2 Realtime verification

- Emergency publishes a versioned `refresh` to the client and selected lawyer's private per-user channels on request creation, decision, cancellation, expiry, progress and consent revocation. The signal carries only a request UUID and version. FastAPI reads still supply all displayed request state.
- The browser coalesces duplicate and older signals, refreshes after reconnect, and polls the authorized API while visible. The bridge renews its session on reconnect, checks account access periodically, and closes by token expiry. The publisher suppresses signals to suspended participants even when the provider still has an open socket.
- Two isolated browser sessions authenticated to hosted Supabase. Own private topics joined, another user's private topic and a guest private join were denied, and the public twin received no private event. Rejoining received the next event. Suspension denied a new join and suppressed delivery to the already open topic.
- Both signed-in browser contexts received hosted signals through the production-built app's SSE bridge. A browser reload reopened the stream and received the next signal. FastAPI denied a new SSE connection from the suspended account with HTTP 403. The probe used disposable Auth identities without a lawyer role or urgent request records and removed those identities and profiles afterward. The configured server secret was absent from the built browser JavaScript.
- FastAPI's expired-JWT test passed. A provider-issued JWT reaching its actual expiration was not observed during the hosted run. The development project has zero approved lawyers, so live accept, decline, cancel and recovery of an actual persisted request remain pending.
- Fresh loopback PostgreSQL regressions passed 93 backend tests with 7 opt-in tests skipped, including Emergency and Non-Emergency database workflows. Playwright passed 25 tests with 2 live-catalog cases skipped. Frontend TypeScript, ESLint and production build passed.

## Chunk 7 verification

- The migration added ten RLS-enabled tables with no browser grants, exactly eight mapped categories, and a receive-only Supabase Realtime policy. The approved development project still has zero approved lawyers and zero urgent requests.
- Connected the urgent intake, targeted quote review, request history, lawyer inbox, opt-in and heartbeat, state decisions, on-site progress and participant case handoff. Requests expire after three minutes. Automatic reassignment is absent.
- Presence expires after 90 seconds. Matching requires verified active professional access, approved practice scope, urgent opt-in, fresh heartbeat, the correct published mode and location coverage, and spare capacity. The planned workflow shares only the lawyer capacity lock and checks for overlap with active urgent commitments.
- Manual on-site addresses work without GPS. Exact location is disclosed to the selected lawyer only after acceptance while consent remains active. Private Supabase Broadcast sends a refresh signal with no request details. The browser refreshes authorized FastAPI data on reconnect and periodically while visible.
- The original Chunk 7 run passed 71 backend tests with disposable loopback PostgreSQL, 4 read-only development-database tests and 27 Playwright tests. Local fixtures covered eligibility, heartbeat, duplicate targeting, expiry, decline and retry, on-site consent and revocation, handoff and competing accept/cancel transactions. The signed-in browser GPS-denial walkthrough remains pending.
- Provider gaps include map tiles, geocoding, routing, browser phone sessions, video room and join tokens, and an explicitly consented live position feed. These capabilities display unavailable. Chunk 4 Storage setup is tracked below. Case workspace and payments remain future stages.

## Chunk 6 verification

- Applied the reviewed migration and verified six RLS-enabled booking tables with no browser grants. The approved dev database contained zero bookings and zero approved lawyer applications at verification.
- Connected planned appointment selection, quote review, client request history and details, and the selected lawyer's inbox and decisions. A client may accept or reject an alternative, or explicitly select another lawyer after a decline.
- Availability uses dated windows and duration-aligned slots in Pakistan time. Transactional per-lawyer capacity locks serialize holds and booking changes. Holds expire after the applicable response deadline and stop affecting availability immediately. Scoped reads and mutations reconcile expired request states. Direct or immediate requests remain unavailable.
- Audited transitions distinguish acceptance, confirmation and activation. The development policy defaults to no prepayment. Enabling prepayment leaves accepted requests unpaid, and case handoff stays blocked until verified payment. Checkout is pending Chunk 9 and case persistence is pending Chunk 8.
- Pytest on a disposable loopback PostgreSQL cluster passed 58 tests, with 7 other opt-in development-database tests skipped in that run. Six booking database scenarios covered ownership, quote and capacity checks, idempotent submission, rescheduling, expiration, payment gating and concurrent slot and accept/cancel protection. Booking mutations rolled back and the cluster stopped after the suite.
- Four additional read-only dev database regressions passed against the approved project. Test lawyer fixtures were confined to the disposable local cluster.
- TypeScript, ESLint and the production build passed. All 24 Playwright tests passed, including planned return paths, guest denial for booking and slot endpoints, and live read-only catalog coverage.

## Chunk 5 verification

- Applied `0004_catalog` after reviewing the complete SQL and checking the target and previous revision. Verified all 38 canonical names and slugs in order. No professionals or offerings were seeded.
- The public catalog and directory use live FastAPI reads. Search supports area, text and aliases, coverage city, jurisdiction, service mode, maximum fee and upcoming planned availability.
- Approved, active lawyers can maintain offerings, published PKR fees and dated planned availability. Fee and scope changes append pricing versions. Search requires an approved application, active credentials, an active role and professional access, approved area, and a published offering. Account and booking restrictions hide results.
- Manual planned intake, confirmed briefs and scoped search are connected. AI classification is unavailable. Availability is expressed as dated windows at this stage. Recurring schedules and reservation behavior are outside this implementation.
- The development database has zero approved lawyer applications. Live offering publication and positive search results remain unverified. No accounts were artificially approved for catalog testing.
- Final checks passed with 55 Pytest tests including live dev PostgreSQL/RLS, 22 Playwright tests including live read-only catalog and empty directory results, TypeScript, ESLint and the production build. The existing Starlette TestClient warning remains.

### Pending Chunk 4 Storage acceptance

- The development bucket `wakeelnow-verification` is private and allows only PDF, JPEG and PNG. Its 20 MiB limit (20,971,520 bytes) matches FastAPI, the web form and the document metadata constraint in Alembic revision `0008_verification_size`.
- The configured server-only credential in the ignored root `.env` authenticated successfully to the development bucket. The API rejects publishable credentials for evidence Storage.
- The FastAPI adapter requires a passing ClamAV scan and a valid PDF, JPEG or PNG before it writes an object. Eligibility for download remains enforced by the verification module, with attachment delivery and integrity checks.
- ClamAV 1.5.5 is installed on the local development host. FreshClam installed the official signature databases, and scanner paths are set in the ignored backend environment. A regularly running signature updater is required on any deployment host.
- The real scanner and format validator accepted generated PDF, JPEG and PNG samples. Windows Defender detected the standard antivirus test signature, and FastAPI blocked the upload with a scanner error. Automated tests verified that both a positive ClamAV detection and scanner errors prevent the Storage write.
- Backend regressions passed with 82 tests and 10 skipped. The run included the approved dev database checks and verification workflow fixtures that roll back. Storage adapter tests use mocked provider responses.
- The 10 MiB follow-up passed 81 backend tests with 17 optional tests skipped. Frontend lint, TypeScript and production build passed. The upload intent and streamed content tests cover the exact limit and one byte over. Development readiness returned HTTP 200, and real ClamAV and the PDF validator accepted a generated PDF at exactly 10,485,760 bytes.
- A generated PDF passed real ClamAV scanning, uploaded through the FastAPI Storage adapter, and downloaded with identical bytes. The public URL was denied and Supabase confirmed deletion of the test object. This check exercised the Storage adapter and did not use a signed-in lawyer or reviewer session.
- An earlier 10 MiB live upload succeeded. Its download did not complete after the bucket was changed to 20 MiB. Cleanup found zero smoke-test objects. The subsequent application update aligns the limit with the 20 MiB bucket.
- The 20 MiB follow-up verified migration `0008_verification_size` and development API readiness. A generated 20,971,520-byte PDF passed ClamAV, uploaded through the FastAPI Storage adapter, and downloaded byte for byte. The public URL was denied, and cleanup verified zero smoke-test objects. The backend suite passed 81 tests with 17 skipped, including exact-limit and one-byte-over coverage for the upload endpoints. Frontend lint, TypeScript and the production build passed.

Evidence uploads remain fail-closed. See the [README](../README.md) for configuration.

## Chunk 4 verification

- Applied and verified `0003_verification`. Bootstrapped the designated verified admin through the operator script and confirmed the committed admin grant and audit entry. No synthetic applications persisted.
- Lawyer signup, applications, submission, correction and evidence management are connected to the verification API. The staff queue supports claim, evidence access, approval, rejection and requests for corrections. A lawyer role is granted by approval and professional access activation is checked separately.
- Live signed-in browser verification remains pending. Browser tests use the public signup entry and unauthenticated guards. Database workflow tests use synthetic records in rolled-back connections and an in-memory evidence double.
- Final checks passed with 50 Pytest tests (including dev PostgreSQL/RLS), 19 Playwright tests, TypeScript, ESLint and the production build. The integration suite verified document replacement, corrections and resubmission, approval and rejection, deterministic review history, and suspended-account denial.

## Chunk 3 verification

| Check | Result |
|---|---|
| Alembic | Verified the session pooler target, previous revision `0001_baseline`, empty application namespace and full offline SQL. Applied `0002_identity` and confirmed it is current. |
| PostgreSQL / RLS | All five identity tables have RLS enabled. Catalog checks verified the `auth.users` foreign key and unique client profile. Read-only tests confirmed denied direct access for `anon` and `authenticated`. |
| Backend regression | 36 tests passed with `WAKEELNOW_TEST_DEV_RLS=1` and the approved dev DSN. Covered missing tokens, issuer/audience/expiry, provider rejection, unverified email, wrong roles, profile field allowlists, duplicate bootstrap protection, restrictions and RLS. The existing Starlette TestClient warning remains. |
| Live readiness | HTTP 200 after migration. Guest access to protected identity and dashboard reads returned HTTP 401. |
| Playwright | 16 passed. Covered guest route protection, separate legal entry guards, safe return destination, invalid callback, public navigation, 404 and FastAPI health. No real email was sent. |
| TypeScript, ESLint and production build | Passed. Next.js regenerated its route types after the callback shell became a route handler. |
| Hosted Auth settings | Project Auth responded 200. Email provider and signup are enabled, email confirmation is required, and phone provider is disabled. Dashboard Site URL and redirect allowlist were not independently inspected. |

The implemented flows use Supabase Auth for email/password signup, resend, callback, sign-in/out, recovery and session refresh. FastAPI validates project access tokens with Supabase and derives roles and restrictions from PostgreSQL. Client onboarding collects name, city, language and development terms after verification. The dashboard reads the protected API and displays empty collections for domains without records in this phase.

Live acceptance still requires confirming the configured localhost callback allowlist and verifying email confirmation, successful sign-in, profile persistence, authenticated dashboard, refresh, logout and password recovery with an approved test inbox. No accounts or OTP messages were created by automated tests.

## Chunk 2 verification

| Check | Result |
|---|---|
| `npm run typecheck --workspace apps/web` | Passed. |
| `npm run lint --workspace apps/web` | Passed. |
| `npm run build --workspace apps/web` | Passed. |
| `npm run test:e2e --workspace apps/web` with `WAKEELNOW_BROWSER_CHANNEL=chrome` | 12 passed. All 78 registered route patterns returned 200 without redirects for the shell fixture paths. Checks covered internal links, portal navigation, back/forward history, 404, case detail navigation, separated planned and urgent forms, local validation and live health loading/failure/retry. |
| `python -m pytest -q` from `services/api` | 8 passed. The existing Starlette TestClient warning remains. |

Chunk 2 added frontend routes and components. It uses the existing FastAPI health endpoint. Authorization, account sessions, lawyer verification, live booking, urgent dispatch, case data and finance remain deferred. Forms check sample input locally. No schema changes or migrations were needed.

## Chunk 1 completion

Baseline `0001_baseline` was applied to the approved Supabase development project `pbvqgevojdidkrwtzxec` on 25 November 2026. Live PostgreSQL readiness passed with verified TLS after migration.

## Chunk 1 verification

| Check | Result |
|---|---|
| `python -m pytest -q` from `services/api` | 8 passed. Readiness success exercised the probe with a test connection. Missing configuration and connection failures return sanitized 503 responses. |
| `npm run lint --workspace apps/web` | Passed. |
| `npm run typecheck --workspace apps/web` | Passed. |
| `npm run build --workspace apps/web` | Passed. |
| `npm run test:e2e --workspace apps/web` with `WAKEELNOW_BROWSER_CHANNEL=chrome` | 2 passed. Both apps started on loopback, Chrome reached FastAPI, and the UI recovered after an interrupted request. |
| `python -m alembic heads` and `python -m alembic upgrade head --sql` from `services/api` | Single head and offline SQL verified. Online execution refused the unconfigured target. |
| Live Supabase readiness and migration | Verified the approved session pooler target and database identity. No previous Alembic revision or conflicting relations were found. Reviewed the full offline SQL, applied `0001_baseline`, and confirmed it is the current head. Live `GET /api/v1/ready` returned 200 after migration. All 8 backend tests passed after application. |

Verified with Node.js 24.22.3, Next.js 16.4.6, TypeScript 5.9.3, Playwright 1.65.1, Python 3.14.10, FastAPI 0.165.0, SQLAlchemy 2.0.58, Psycopg 3.3.9 and Alembic 1.20.1. The backend suite emitted a Starlette TestClient deprecation warning for its current HTTPX adapter.

## Design decisions submitted for approval

- One Next.js application, one FastAPI modular monolith and one Supabase PostgreSQL database per environment. Sole application migration history with Alembic.
- Independent planned and urgent domain state machines. Shared capacity protects the same lawyer's overlapping commitments.
- Accepted engagement is the source of payment and case authorization. Immutable quote and verified gate create one private case. Propose no prepayment only for the internal pilot, with the paid gate present in the contract.
- One identity may hold client and lawyer profiles with independent unprivileged capabilities. Staff roles require an explicit grant.
- Provide the authorized case handoff in Chunk 6, durable urgent event delivery in Chunk 7, and case persistence in Chunk 8.
- Use explicit API paths and names from the approved contract when the blueprint and prompt pack present multiple proposals. Resolve source conflicts here before coding.

## Open requirements

| Decision | Needed by | Proposed direction |
|---|---|---|
| Final workspace and dev/test projects | 1 | Use this workspace for V6, confirm isolated Supabase targets and DB connection profile |
| Email verification, staff bootstrap and stronger staff authentication | 3–4 | Email-first, use test inbox; controlled staff grant and verified stronger session |
| Credential evidence, authority/jurisdiction and representation rules | 4–5 | Human review with Pakistan-specific validation and auditable assignments |
| Scheduling and service policy | 6 | Exclusive slots, explicit expiry and cancellation, fixed-scope pilot; direct-request mode stays unavailable until a safe commitment-window input is approved |
| Urgent presence TTL, response deadlines, service area and supply | 7 | Server-defined policy, verify lawyer supply and safety guidance before live rollout |
| Maps, geocoding, routing and phone/video capability | 7 if enabled | Manual coarse location and truthful capability status until provider proof |
| AI terms and consent | 5 if enabled | Optional, minimal-data draft only |
| Storage scanner, case access, privacy and retention | 4 evidence, 7 location, 8 cases | Explicit retention, grant expiry, revocation, verified scanning and approved deletion handling |
| Payment provider, deposit, refunds, payouts and settlement | 9 | Sandbox first, verify capability and financial operations |
| Hosting, restore targets, monitoring and public operations | 10 | Identify environment and verify rehearsals, obtain separate release approval |

## Applied baseline

The baseline created the private `wakeelnow` schema and recorded its revision in `public.wakeelnow_alembic_version`. Browser roles `anon` and `authenticated` lack schema usage and version-table read access. The SQL affected only the new objects and did not modify Supabase-managed schemas or remove data.

See [architecture](architecture.md) and [delivery plan](chunk-plan.md). Review Chunk 6 before starting Chunk 7.
