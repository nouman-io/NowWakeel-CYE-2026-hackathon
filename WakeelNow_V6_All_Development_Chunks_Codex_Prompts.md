# WAKEELNOW V6 — COMPLETE CODEX DEVELOPMENT CHUNKS

**Use:** Copy exactly one chunk prompt into Cursor/Codex at a time, starting with Chunk 0. Do not run the next chunk until the previous report is reviewed.  
**Canonical specification:** `WakeelNow_V6_Complete_Functional_System_Blueprint.md` (V6 functional blueprint).  
**Build approach:** Fresh project; write the frontend and backend yourself as real working code. Functional, accessible pages are sufficient throughout implementation.  
**Stack:** Next.js + TypeScript, Python FastAPI, Supabase PostgreSQL / Auth / private Storage / Realtime, SQLAlchemy + Psycopg 3, Alembic, Pytest, Playwright.  
**Hard boundary:** Non-Emergency (planned) and Emergency (urgent) must remain separate domains, APIs, routes, state machines and tests. Share only generic services (identity, lawyer verification, catalog, cases, files, payments, notifications).

## Global execution contract (applies to EVERY chunk)

1. Read the V6 blueprint and any earlier chunk completion reports. If the blueprint is absent, explicitly say so and use the contract in this file; do not invent missing requirements.
2. Work in the newly created V6 project, not the old V5 project. Do not delete the old project or copy its business/demo logic. For Chunk 0, do not write runtime code. For Chunk 1, create the new repo only in the approved new location.
3. Inspect existing files before editing. Do not destroy unrelated work. Initialize Git and make a checkpoint for each approved chunk where possible.
4. Use smallest sensible structure: one modular monolith FastAPI service, one Next.js app, one PostgreSQL database, no microservices or extra queues unless actual need is proven.
5. Implement **real behavior**, not success screens backed by fabricated data. If external credentials are unavailable, implement a clean provider interface, a truthful unavailable state and deterministic tests; mark it blocked, not complete.
6. For behavior changes use tests first (RED → GREEN → refactor). Use the actual repository scripts. Never hide, skip or delete failing tests to claim success.
7. Sensitive identity, eligibility, request transitions, document access, pricing and payments must be validated server-side. Never trust a browser role, price, booking status, approval field or GPS value without validation/consent.
8. Follow Supabase Auth as the identity source. Application DB schema changes are authored with **one Alembic history**. Respect Supabase-managed `auth`/`storage` schemas. RLS is mandatory where direct frontend DB access is used; FastAPI must independently authorize every protected request.
9. Use only authorized test accounts and isolated test resources. Before migrations inspect schema, target and impact. No destructive migration, database reset, real charge or production deployment without explicit approval. Never print secrets or include them in prompts.
10. Every new page needs usable navigation, forms, loading/empty/error/retry handling and keyboard accessibility. Do not spend effort on appearance; there is no external visual reference requirement.
11. Do not change another chunk's domain except for a necessary shared contract change, with regression tests.
12. At the end report: files changed, migrations (created/applied and DB), endpoints, flows, tests with actual commands/results, provider keys still required, known limitations, and STOP for approval.

### Required default logical role policy
- Guest: public information only.
- Client: own protected intake, requests, cases.
- Lawyer applicant: own verification materials; not eligible for bookings.
- Approved lawyer: own services, availability, assigned requests/cases.
- Reviewer: verification decisions only within assigned permissions.
- Admin/support/finance: role-specific auditable operations; no blanket private access.
- No bidding, auto-assignment, fake reviews, fabricated location, guaranteed legal outcome or invented availability.

---

# CHUNK 0 — ARCHITECTURE FREEZE & DEVELOPMENT CONTRACT

**Copy-paste into Codex:**

```text
WAKEELNOW V6 — CHUNK 0 ONLY: ARCHITECTURE CONTRACT

We are rebuilding WakeelNow from zero. Do not write application runtime code in this chunk. Use the attached V6 functional blueprint as the source of truth. Produce lean, actionable architecture documents for implementation.

TASKS:
1) Define the new monorepo: apps/web (Next.js + TypeScript), services/api (FastAPI), services/api/alembic (sole application migrations), docs, tests/e2e, scripts. One backend service and one database. Do not add microservices, Redis or Celery unless a demonstrated requirement requires them.
2) Establish domain boundaries: auth/users, clients, lawyers/verification, catalog/discovery, non_emergency, emergency, cases/messaging/documents, finance, notifications, admin. Non-Emergency and Emergency have independent APIs and request state machines.
3) Write the full route registry for public, auth, client, lawyer and admin portals. Include separate /client/non-emergency/* and /client/emergency/* route groups, required login and expected state/data for each page.
4) Define role/permission matrix, data ownership rules, confidential files and location access rules. Ordinary signup never creates an admin or approved lawyer.
5) Define schema ERD and core database entities/constraints. Include Supabase Auth user UUID mapping, lawyer verification, 38 practice areas, published service fees, planned bookings/slots, urgent requests/presence, cases, files, messages, payments, reviews, notifications, staff audit. State source-of-truth and migration ownership explicitly.
6) Define typed v1 API contract groups with request/response bodies, auth requirements and error status codes; avoid implementing endpoints yet.
7) Write the planned flow and urgent flow diagrams, status transitions, cancellation/retry/expiry/concurrency rules. Client chooses a verified eligible lawyer explicitly; no bidding or automatic assignment.
8) Define minimal provider interfaces and WHEN keys are needed: Supabase, email/SMS, AI (optional), maps/geocoding/routing, calling, payment sandbox. Never claim unconfigured capabilities work.
9) Define tests and acceptance evidence for each of Chunks 1–10, including multi-user negative tests, database/RLS tests and actual end-to-end user flows.
10) Record any conflicting/missing requirements as explicit open decisions; pick conservative defaults without inventing live provider capabilities.

OUTPUT: docs/architecture.md, docs/routes.md, docs/database.md, docs/api-contracts.md, docs/roles.md, docs/workflows.md (Mermaid diagrams), docs/integrations.md, docs/testing.md, docs/chunk-plan.md, docs/status.md. Keep these docs concise but complete.

STOP. Present the files and decisions for approval. Do not start Chunk 1.
```

**Accept when:** domains/roles/routes/ERD/API contracts/flow states are mutually consistent and scope is explicit. **Keys needed:** none.

---

# CHUNK 1 — FRESH REPO + RUNNING FOUNDATION

```text
WAKEELNOW V6 — CHUNK 1 ONLY: PROJECT SCAFFOLD + SUPABASE FOUNDATION

Read the approved Chunk 0 docs. Create the NEW V6 project in the user-approved new location. Do not touch or overwrite V5.

IMPLEMENT:
1) Initialize Git, README, .gitignore, .env.example and lightweight local run scripts. Never commit .env or secrets.
2) Bootstrap apps/web with Next.js + TypeScript, basic route shell and one working homepage; use simple semantic markup.
3) Bootstrap services/api with FastAPI, Pydantic settings, routers, DB session/dependencies, error responses, request IDs, safe logs, health and readiness endpoints. Create domain packages including separate non_emergency and emergency.
4) Configure SQLAlchemy + Psycopg 3 and Supabase PostgreSQL using secure TLS, timeouts and supported pooler settings. Identify direct/session/transaction connection suitability; do not blindly copy psycopg2 samples.
5) Establish Alembic as the ONLY application-schema migration mechanism, with a non-destructive baseline. Do not modify Supabase Auth-managed schemas.
6) Configure frontend API base URL/CORS for local development. Provide basic typed API client.
7) Add Pytest, frontend typecheck/build and Playwright smoke test scripts. Set up optional simple CI if practical.
8) Use an isolated test DB; if Supabase credentials are not configured, keep connectivity tests clearly blocked and make offline unit tests pass.

API: GET /api/v1/health; GET /api/v1/ready (DB check, sanitized 503 on failure).
TEST: app startup, health, readiness failure/success, CORS, invalid config, baseline migration safety, frontend build and route smoke. Record actual commands/results.
PRECautions: no business tables unless baseline requires; no destructive migrations; no mock live database status; never print DSN/keys.
DELIVER: running web + FastAPI, environment templates, non-destructive migrations, tests, setup instructions and status. STOP; no Chunk 2.
```

**Accept when:** both servers run; health works; readiness reports reality; schema migration was tested on isolated database; test/build results recorded. **Keys:** Supabase project URL, publishable key, database DSN, TLS CA if required.

---

# CHUNK 2 — ALL FUNCTIONAL ROUTE SHELLS + API CLIENT

```text
WAKEELNOW V6 — CHUNK 2 ONLY: COMPLETE FRONTEND ROUTE AND FORMS FOUNDATION

Implement the functional Next.js application route infrastructure defined by the approved docs. Do not connect business data or invent fake backend state.

IMPLEMENT:
1) Public pages, auth pages, client dashboard and separate non-emergency/emergency entry routes, lawyer application/operations routes, admin routes, case/payment/support routes as specified in route registry.
2) Basic accessible semantic page templates, navigation, breadcrumbs where needed, inputs, select/date/upload controls, tables and simple feedback; priority is working routing/forms rather than polish.
3) Typed API client with bearer token injection interface, sanitized errors, timeouts, cancellation, 401 recovery, validation type contracts. Do not persist secrets as demo user state.
4) Basic route access metadata and auth/loading states in preparation for Chunk 3; do not falsely claim frontend guards are backend security.
5) Separate feature folders, route groups and state structures for non_emergency and emergency. Shared forms/types/utilities should be truly generic.
6) Include empty/loading/error/no-result/retry states for each route. Unsupported actions must be explicitly unavailable rather than showing fake completion.
7) Confirm every route exists from registry; avoid hundreds of duplicate components and avoid placeholder links that silently do nothing.

TEST: route existence, navigation, accessible form controls, API client error handling, frontend build/typecheck, protected route state placeholders, responsive usability at common viewport widths (without spending effort on visual styling).
DELIVER: route coverage report, frontend tests/results, exact backend APIs expected by each route. STOP; no real auth or bookings yet.
```

**Accept when:** all agreed routes and basic forms work, navigation is coherent, no fabricated data/actions. **Keys:** none beyond foundation.

---

# CHUNK 3 — REAL CLIENT AUTH + ROLES

```text
WAKEELNOW V6 — CHUNK 3 ONLY: AUTHENTICATION AND CLIENT IDENTITY

Implement real Supabase Auth and protected FastAPI endpoints. Use the existing V6 route shells; do not create parallel login systems.

IMPLEMENT:
1) Signup, supported email confirmation/OTP, login, logout, session refresh, password recovery, profile completion. Phone OTP only if an actual configured SMS provider works; never hardcode codes.
2) Tables: user_profiles, client_profiles, user_role_assignments, consents, restrictions. Link to Supabase Auth UUID. Alembic migrations and appropriate RLS rules, no plaintext passwords.
3) Verify Supabase JWT signature, issuer/audience/expiry as applicable; resolve roles/account status server-side. Public signup can only receive unprivileged role.
4) API: GET /api/v1/me; PATCH /api/v1/me/profile; GET /api/v1/me/permissions; POST /api/v1/me/consents; GET /api/v1/client/dashboard. Use Supabase Auth SDK/API for auth operations rather than duplicating password flows.
5) Enforce API authorization for clients vs lawyer applicants/approved lawyers/reviewers/admin. Protect client requests/cases from unauthenticated users. Public safety/information remains open.
6) Real dashboard with true empty states; preserve safe intended destination (including selected practice area) after login. Non-Emergency and Emergency still do not submit requests.
7) Configure authorized test inbox and local redirect URLs. Do not run destructive tests against production or treat manually created user as a full signup E2E proof.

TEST: signup-confirm-profile-login-logout, JWT tampering/expiry, 401/403, role spoofing, suspended user, cross-account profile edits, refresh/recovery and callback redirects, RLS, real isolated Auth integration. Report email delivery blockers honestly.
DELIVER: migrations, APIs, auth settings, working journeys and actual test results. STOP; no Chunk 4.
```

**Accept when:** actual user can register and sign in, server enforces permissions, no demo role bypass. **Keys:** Supabase Auth config; email sender/test inbox, SMS only if used.

---

# CHUNK 4 — LAWYER REGISTRATION + STAFF VERIFICATION

```text
WAKEELNOW V6 — CHUNK 4 ONLY: LAWYER ONBOARDING AND MANUAL APPROVAL

Implement professional applicant and reviewer workflows end-to-end.

IMPLEMENT:
1) Lawyer sign-up using existing Supabase identity, contact verification, professional profile, enrollment/bar council details, practice claims, document requirements and explicit review/submit.
2) Private Supabase Storage for identity/credentials; owner-scoped upload authorization, file size/type limits, malware scanning strategy, short-lived authorized access and access logging. Never make CNIC/documents public.
3) State machine: DRAFT -> SUBMITTED -> UNDER_REVIEW -> APPROVED / CHANGES_REQUESTED / REJECTED; approved -> active/suspended/reverification. Reject invalid transitions; store reason and reviewer audit. Required fields/documents gate submission.
4) Reviewer dashboard: queue, open submitted application, view only authorized documents, request corrections, approve/reject. Only authorized staff can make decisions; public signups cannot grant reviewer/admin roles.
5) Approved lawyer activates account but cannot receive requests until later service/availability requirements are met.
6) APIs: POST/PATCH /api/v1/lawyer/applications; POST /api/v1/lawyer/applications/{id}/submit; POST /api/v1/lawyer/documents/upload-intent; GET /api/v1/lawyer/verification-status; GET /api/v1/admin/verifications; GET /api/v1/admin/verifications/{id}; POST /api/v1/admin/verifications/{id}/decision. Adjust exact methods/paths to approved contracts.
7) Migrate verification, documents, decisions and audit entities with safe constraints/RLS.

TEST: missing proofs, incomplete application, duplicate submit, unapproved professional cannot publish, staff-only approval, rejected/corrections journey, private files and cross-user access. E2E applicant -> reviewer -> approved. Do not invent automated official credential verification.
DELIVER: working pages/API/storage permissions/migrations/tests. STOP; no Chunk 5.
```

**Accept when:** approval is an actual trusted staff event and private evidence is protected. **Keys:** Supabase private Storage; no official verification API presumed.

---

# CHUNK 5 — 38 PRACTICE AREAS + SERVICES + SEARCH

```text
WAKEELNOW V6 — CHUNK 5 ONLY: LEGAL CATALOG, LAWYER SERVICES AND ELIGIBLE DISCOVERY

Implement the canonical legal catalog and shared professional/service discovery.

IMPLEMENT:
1) Seed exactly the 38 practice areas from the V6 blueprint (the All filter is not a practice area). Canonical stable IDs/slugs; manual search/filters/synonyms.
2) Approved lawyer profile and professional area associations, jurisdiction/coverage, supported modes, languages, active services, published prices, fee/scope version history.
3) Lawyer can create/edit/deactivate own services after approval. Server validates published price, scope, ownership and required eligibility.
4) Approved+active+relevant+service/coverage/mode matching; no unapproved, suspended or irrelevant professionals in results. Explain filter reasons without fabricated scores/ratings.
5) Public catalog and profile endpoints, plus authenticated legal intake and editable brief. Manual intake works without external AI. Optional AI classification can be added only with a configured provider; AI cannot certify a lawyer or decide legal outcome.
6) APIs: GET /api/v1/practice-areas; GET /api/v1/lawyers; GET /api/v1/lawyers/{id}; POST/PATCH /api/v1/lawyer/services; GET /api/v1/search/lawyers; POST /api/v1/intakes; PATCH /api/v1/intakes/{id}/brief; optional classify endpoint.
7) Add indexes/pagination, ownership constraints and real data-driven empty states. Maintain clear separation: discovery is shared, booking requests remain in separate domains later.

TEST: 38 counts/ids, area search, filtered service matches, unapproved exclusion, price tampering, cross-lawyer edits, invalid jurisdiction, manual fallback, genuine DB results. E2E client -> area/brief -> eligible lawyer profile.
DELIVER: migrations, seed, APIs, functional forms, tests and limitations. STOP; no booking implementation yet.
```

**Accept when:** a client finds only eligible verified professionals using real DB records. **Keys:** AI key optional; not required for manual flow.

---

# CHUNK 6 — NON-EMERGENCY COMPLETE (INDEPENDENT)

```text
WAKEELNOW V6 — CHUNK 6 ONLY: COMPLETE NON-EMERGENCY / PLANNED LEGAL SERVICES

Work ONLY in the non_emergency domain and generic shared interfaces. Do NOT create emergency requests or urgent presence state here.

END-TO-END CLIENT JOURNEY:
Authenticated client -> manual/AI intake and editable brief -> eligible lawyer search -> client chooses a specific lawyer -> published service -> actual slot/allowed request mode -> review scope+fee -> targeted request -> selected lawyer accept/decline/reschedule -> confirmed booking -> payment-required gate when applicable -> case handoff later.

IMPLEMENT:
1) Separate /client/non-emergency/* pages and /api/v1/non-emergency/* endpoints with their own Pydantic contracts, domain services and state machine.
2) Tables for planned requests, appointment slots/exceptions/reservations, booking snapshots (fee/scope/service), reschedule proposals, status history, cancellation records and idempotency keys.
3) Server-side required-step validation: no service, slot/mode, required brief, explicit lawyer choice or valid fee snapshot => cannot submit; deep-link or direct API calls cannot bypass.
4) Selected lawyer can accept/decline/propose reschedule; client confirms proposal or chooses another lawyer. No auto-assignment and no competing bids.
5) Implement atomic slot capacity and concurrent reservation handling; retries and duplicate submissions are idempotent; expiry/cancellation races are safe. Booking and payment states are separate.
6) APIs (adjust to approved contracts): POST /api/v1/non-emergency/requests; GET /api/v1/non-emergency/slots; POST /api/v1/non-emergency/requests/{id}/submit; POST .../{id}/accept; POST .../{id}/decline; POST .../{id}/reschedule; POST .../{id}/cancel; GET request/list endpoints.
7) Functional lawyer request inbox, client status and schedule pages. On refresh, reload authoritative DB state. If no payment provider configured, retain honest PAYMENT_REQUIRED status instead of fake paid/active state.

TEST: missing steps, unauthorized/incorrect lawyer, approval changed, stale slot, conflicting bookings, price manipulation, double submit, cancel-vs-accept race, decline, reschedule, unpaid gate, client/lawyer multi-session E2E. Database outcome must be asserted, not only HTTP 200.
DELIVER: independent module, migrations, API contracts, functional end-to-end tests. STOP; Emergency is Chunk 7.
```

**Accept when:** real client-to-chosen-lawyer planned request and decision work without shortcuts. **Keys:** no additional provider required initially.

---

# CHUNK 7 — EMERGENCY COMPLETE (INDEPENDENT)

```text
WAKEELNOW V6 — CHUNK 7 ONLY: COMPLETE URGENT LEGAL ASSISTANCE

Work ONLY in emergency domain and documented shared interfaces. Keep all planned booking logic untouched.

EIGHT CATEGORIES: Police & Arrest; Property & Eviction; Family Safety & Protection; Court & Deadlines; Accident & Liability; Business & Regulatory; Cybercrime & Digital Threats; Other Urgent Matters.

END-TO-END:
Authenticated client -> urgent category -> situation and safety -> phone/video/on-site mode -> city/service area or consented meeting location -> eligible accepting-now lawyer list -> client selects one specific lawyer -> price/consent review -> targeted urgent request -> selected lawyer accept/decline/timeout -> confirmed service -> remote session or consented on-site progress -> shared case handoff.

IMPLEMENT:
1) Separate /client/emergency/* and /api/v1/emergency/* domain, independent validations, request/attempt tables and state machine.
2) Fresh availability requires approved lawyer, relevant category/jurisdiction/service, explicit urgent opt-in, fresh server-timestamp heartbeat, supported mode and available capacity. Never display permanent 'online' as live proof.
3) Server rechecks eligibility on selection/submit and atomic accept. Only targeted lawyer can accept; cancellation/accept/expiry races are handled transactionally; never auto-select another lawyer.
4) Authoritative status persisted in DB. Authorized Supabase Realtime signals update clients/lawyers; refresh and reconnect must refetch state. Private channels and minimal sensitive notification content.
5) Location: explicit consent, manual city/address fallback, map/geocoding/routing provider interface, no made-up lawyer pins, distance, ETA or tracking. Approximate discovery vs precise location-sharing scopes separated. Stop sharing/revoke consent; prevent unrelated users seeing location.
6) Voice/video: integrate only a configured provider; otherwise accurately report unsupported. On-site status (preparing/en route/arrived/in session) only with authorized actor and fresh data. Official safety guidance remains public.
7) APIs: POST/PATCH /api/v1/emergency/intakes; GET /api/v1/emergency/available-lawyers; POST /api/v1/emergency/requests; GET .../requests/{id}; POST .../{id}/accept, /decline, /cancel, /progress, /location; POST /api/v1/emergency/presence/heartbeat.
8) Lawyer urgent inbox, client pending/accepted/no-results/retry and attendance pages are all functional; no fabricated offers or tracking.

TEST: missing input, stale presence, busy/not-approved lawyer, wrong lawyer accepts, request expiry, duplicate submission, cancel-vs-accept, real authorized realtime updates, GPS denied, location consent revoked, no result, lost connection and client/lawyer E2E. Preserve planned booking tests.
DELIVER: domain migrations/APIs/realtime policies/integration coverage, provider dependency report. STOP; no Chunk 8.
```

**Accept when:** real targeted urgent request and acceptance persist, with permission-scoped realtime updates. **Keys:** Supabase Realtime; maps/geocoding/routing only for live maps; calling provider only for real calls.

---

# CHUNK 8 — SHARED CASES, MESSAGES, FILES, NOTIFICATIONS

```text
WAKEELNOW V6 — CHUNK 8 ONLY: SHARED CASE WORKSPACE

Implement one secure case domain used by both independently confirmed Non-Emergency and Emergency engagements.

IMPLEMENT:
1) Cases only from trusted booking state transitions, with idempotent creation and correct payment gate. Client, assigned lawyer and scoped staff permissions.
2) Case overview, milestones, appointments, completion/acknowledgment rules; reference originating planned/urgent request without duplicating their state machines.
3) Persistent paginated messaging with sender from verified identity, proper timestamps/unread state, idempotent send; authorized realtime messages and reconnect synchronization.
4) Private Supabase Storage case files with file validation/scanning strategy, scoped access grants, signed URL expiry, revoke/remove policies and audit. No public legal documents.
5) In-app notifications and reliable event/outbox delivery for booking, urgent, case, message and verification events. Email/SMS only if provider configured. No fake sent notifications.
6) APIs: GET /api/v1/cases, /cases/{id}; GET/POST /cases/{id}/messages; GET /cases/{id}/documents; POST /cases/{id}/documents/upload-intent; POST /cases/{id}/milestones, /complete; GET /api/v1/notifications; PATCH /notifications/{id}/read.
7) Functional client/lawyer case pages and correct empty/error states.

TEST: unauthorized case and file read, unrelated lawyer access, forged sender, duplicate message/case event, expired signed URL, invalid upload, declined booking must not create case, incomplete payment gate, refresh/realtime sync and two-user message E2E.
DELIVER: migrations/RLS/storage rules, API + frontend case functionality and tests. STOP.
```

**Accept when:** users access only their authorized cases, exchange persisted messages and securely share files. **Keys:** Supabase Storage/Realtime; external messaging provider optional.

---

# CHUNK 9 — PAYMENTS, REFUNDS, REVIEWS, STAFF OPERATIONS

```text
WAKEELNOW V6 — CHUNK 9 ONLY: FINANCE + COMPLETE STAFF OPERATIONS

Implement trustworthy payment lifecycle and administration. No real charges until provider selection and explicit approval.

IMPLEMENT:
1) Review payment provider actual Pakistan availability and supported sandbox/webhooks/refunds/payouts. Use adapter interface; sandbox only initially. Never invent escrow or custody.
2) Server-created payment intents tied to actual booking fee snapshots, currency, itemization and idempotency. Payment state is separate from booking/case state.
3) Signed provider webhooks, duplicate/reordered event handling, reconciliation and no client-forged paid flag. Refund eligibility and provider-backed refund status; payouts only when supported.
4) Genuine lawyer earnings from ledger/settlement records; completed engagement reviews only, report/moderation and anti-duplicate rules.
5) Staff operations: user/lawyer suspensions, verification oversight (reuse Chunk 4), booking/urgent monitoring, disputes/support tickets, finance reconciliation, audit logs, minimal permissions for reviewer/support/finance/admin. Sensitive admin actions always attributed and audited.
6) APIs: POST /api/v1/payments/intents; GET /api/v1/payments/{id}; POST /api/v1/payments/webhooks/{provider}; POST /api/v1/payments/{id}/refund-request; GET /api/v1/lawyer/earnings; POST /api/v1/reviews; /api/v1/admin/users, /bookings, /emergencies, /disputes, /payments, /audit, /analytics as approved.
7) Functional checkout/receipt/earnings/reviews/staff pages with real persisted statuses; sandbox label visible where relevant.

TEST: amount tampering, unauthorized intent, webhook forgery, duplicate payment/refund, timeout, out-of-order events, unauthorized financial records, invalid review, staff privilege escalation, suspension effects, dispute E2E and fee/case payment gates. No live charge during tests.
DELIVER: provider capability matrix, migrations, APIs, finance/admin workflows, tests and explicit remaining provider/regulatory blockers. STOP.
```

**Accept when:** sandbox transactions reconcile and staff actions are properly permissioned. **Keys:** payment sandbox + webhook secret; payout capability must be proven separately.

---

# CHUNK 10 — END-TO-END HARDENING + RELEASE READINESS

```text
WAKEELNOW V6 — CHUNK 10 ONLY: COMPLETE SYSTEM INTEGRATION, SECURITY AND RELEASE READINESS

Do not build a parallel project or rewrite working modules. Audit Chunks 1–9 and fix verified defects with regression tests.

IMPLEMENT/VERIFY:
1) Full client signup -> verified session -> profile -> planned intake -> eligible lawyer -> service/slot/brief -> selected lawyer accepts -> payment policy -> case -> messages/files -> completion.
2) Lawyer signup -> credentials/private docs -> reviewer decision -> approved services/coverage -> targeted planned and urgent requests -> case actions.
3) Urgent category/safety/mode/location -> actual fresh eligible list -> client-selected lawyer -> targeted alert -> accepted/declined/expired -> consented remote/on-site help -> case, including no-results fallback.
4) Security review: 401/403, ownership/RLS, upload storage access, rate limits, secrets, webhook signatures, idempotency, concurrency, location consent, admin privilege, confidential logging and dependencies.
5) Database migration safety, backup/restore procedure, monitoring/health, structured error tracing, retry/recovery, pagination and operational configuration.
6) Frontend test coverage: all routes and actual actions; form validation, accessible keyboard/navigation, loading/empty/error states and no browser-only trust assumptions.
7) Run backend unit/integration/RLS tests, frontend build/typecheck, multi-user Playwright E2E, provider sandbox tests and the complete regression suite. Do not claim a passed test without executing it.
8) Separate production-ready versus sandbox-only versus unavailable features in final report; do not deploy, enable live payments or process live sensitive cases without explicit approval and applicable legal/privacy review.

DELIVER: exact commands/results, issue list with severity, API/DB docs, provider status, deployment runbook, backup/recovery and final operational readiness report. Stop for approval.
```

**Accept when:** connected workflows pass end-to-end; remaining limitations are explicit. **Keys:** hosting/monitoring credentials only if preparing a permitted environment.

---

## Simple way to execute

**Start with Chunk 0 only.** Copy its prompt, attach/reference the V6 blueprint, let Codex generate the architecture documents, review the output, then run Chunk 1. Repeat with one chunk per approval. Avoid parallel changes across chunks.

**When a provider isn't configured:** Build/test everything that is independent; leave that external capability accurately marked as blocked. No fake OTP, lawyer location, payment, verification or messaging delivery.
