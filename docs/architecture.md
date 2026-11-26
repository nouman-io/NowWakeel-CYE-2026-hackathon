# WakeelNow V6 architecture

The [functional blueprint](../WakeelNow_V6_Complete_Functional_System_Blueprint.md) is the primary product specification. The [development prompts](../WakeelNow_V6_All_Development_Chunks_Codex_Prompts.md) supply sequencing context. [Status](status.md) records implementation and decisions that require approval.

## Chunk 1 implementation

The workspace root hosts one npm workspace for the Next.js app. FastAPI starts via the application factory and opens database connections on demand. Its current public surface is liveness and readiness. The homepage calls liveness from the browser using the configured public API origin and shows a retryable failure state. Reserved route and module directories establish the future project boundaries. Setup and test commands are in the [README](../README.md).

## Chunk 2 implementation

The web app now has explicit App Router pages and section layouts for every [registered route](routes.md). Shared components provide header, sidebar, forms and page states. Planned and urgent assistance own independent navigation, forms and types within their respective feature folders. Dynamic detail shells validate UUID shape and retain the same reference across related case pages. Portal shells are accessible for preview during this stage. Local field checks and unavailable states are present while authentication and business actions await their assigned chunks.

## Repository map

Chunk 3 uses the Supabase SSR SDK from Next.js server actions, the callback handler and the request proxy. Auth session cookies are HttpOnly, SameSite=Lax and Secure when the configured site origin is HTTPS. The proxy forwards the access token to FastAPI for verification and permission checks. Route guards apply to client, lawyer and admin sections. Identity and consent writes remain in the backend.

~~~text
/
  README.md                  Local setup and architecture index
  AGENTS.md                  Repository instructions and chunk gates
  .env.example               Configuration names and safe examples
  apps/web/
    src/app/(public)/        Public website and safety guidance
    src/app/(auth)/auth/     Registration, recovery and callbacks
    src/app/client/          Dashboard, settings and case entry
    src/app/client/non-emergency/
    src/app/client/emergency/
    src/app/lawyer/
    src/app/admin/
    src/features/            Domain-specific forms and components
    src/components/          Shared accessible UI primitives
    src/lib/                 Auth, API transport, configuration
    tests/                   Frontend unit/component tests
  services/api/
    app/main.py              Single FastAPI application
    app/core/                DB, settings, JWT, errors, tracing
    app/modules/             Domain packages listed below
    app/integrations/        Provider adapters
    alembic/                 Sole application migration history
    tests/                   Pytest unit and integration suites
  docs/                      Approved architecture contracts
  contracts/                 Exported OpenAPI and event contracts in later chunks
  tests/e2e/                 Playwright scenarios
  scripts/                   Development and verification utilities
~~~

## Ownership and dependencies

| Module | Owns | Calls |
|---|---|---|
| identity | Auth mapping, roles, restrictions, consents | Supabase Auth adapter |
| clients | Client profile and dashboard composition | Identity and read interfaces |
| lawyers | Professional profile, service eligibility, availability setup | Identity, verification, catalog |
| verification | Credential claims, evidence, review and decisions | Lawyers via explicit verification events, private files |
| catalog | 38 practice areas, aliases and geographic reference | Reference data only |
| discovery | Services, fee versions, visibility projections, planned intake and optional AI | Catalog, lawyer eligibility, AI |
| non_emergency | Planned intake handoff, slots, reservations, reschedules and booking lifecycle | Discovery, capacity, engagements |
| emergency | Eight-category intake, eligibility, presence, attempts, attendance and location | Discovery, capacity, engagements, map/call adapters |
| engagements | Trusted accepted-source association, quote, payment policy and shared commitment arbitration | Transactional interfaces of source domains, cases, finance |
| cases | Case access, milestones, appointments and completion | Engagements, messaging, documents |
| messaging | Persisted messages and read cursors | Case ACL, notifications |
| documents | Private object lifecycle and access by purpose | Verification or case ACL, storage and scan adapters |
| finance | Payment intents, provider evidence, refunds, settlements, reviews | Engagements, payment adapter |
| notifications | Durable outbox, inbox and delivery retries | Realtime, email/SMS adapters |
| admin | Staff workflows, support, disputes and audit | Scoped commands and read projections of owning modules |

Use router → schema → application service → repository or adapter. Route dependencies enforce identity. Application services enforce resource and transition rules. Modules may compose one transaction using explicit owning-service interfaces. Each module owns its writes. Shared capacity arbitrates only time commitments and exposes no booking transition. Notifications consume committed events. Finance publishes verified facts and invokes engagement policy to activate or hold a case.

~~~mermaid
flowchart LR
  U[Public, client, lawyer and admin routes] --> W[Next.js app]
  W --> A[Supabase Auth]
  W --> F[FastAPI modular monolith]
  F --> P[(Supabase PostgreSQL)]
  F --> S[Private Storage]
  F --> R[Private Realtime]
  F --> X[Configured external providers]
  R --> W
~~~

## Decisions

- One Next.js app, one FastAPI application and one Supabase PostgreSQL database per environment. Use a Next.js server deployment for authenticated routes and callbacks. Select hosting later.
- FastAPI owns business data access. PostgreSQL owns durable constraints and transitions. Supabase Auth owns identities and sessions. Use private Storage and authorization-scoped Realtime as delivery surfaces.
- Use explicit planned and urgent foreign keys for shared records, with exactly-one-source constraints. Finance references the accepted engagement before a case may exist.
- Use PostgreSQL-backed outbox and scheduled expiry/recovery work. A separately invoked command can use the same application packages and DB. Design for retries and crash recovery without introducing an external broker.
- Keep individual booking state machines independent. A shared resource lock and time-range constraints arbitrate competing commitments.
- Public safety guidance is available to everyone. Client selects one eligible lawyer and initiates each attempt. Availability remains informational until authoritative validation. Prohibit bidding, automatic assignment and fabricated provider status.
- Generate OpenAPI from FastAPI when APIs exist, and synchronize TypeScript transport types against the approved [REST contract](api-contracts.md). Redact confidential details from errors, logs, telemetry and events.

See [routes](routes.md), [schema](database.md), [permissions](roles.md), [workflows](workflows.md), [providers](integrations.md), [verification](testing.md) and [delivery plan](chunk-plan.md).

## Demo finance

Chunk 9 uses one PostgreSQL-backed finance module for separate planned and Emergency engagement sources. The existing booking workflow owns acceptance and availability. The demo simulator can activate a planned payment-required booking only after checking its accepted state, deadline and server-owned reservation. Emergency payment is an optional post-acceptance operation independent of urgent coordination.

Prices and commission are recorded in integer PKR minor units. The default 500 basis points are rounded half up, and the original rate is stored on each transaction. Refund ledger entries apply the difference between cumulative rounded commissions, allowing a full refund to reverse the original share exactly. Ledger and audit records are append-only. The development-only simulator performs no real collection, custody, escrow, refund or payout. Real-world fee sharing would require separate compliance review.

## Implemented module inventory

| Module | Implementation |
|---|---|
| Auth, identity and client profiles | `app/core/auth.py`, `modules/identity` and `src/lib/auth` handle Supabase sessions, server-side identity, roles, terms and owned dashboard records. |
| Lawyer onboarding and admin verification | `modules/verification` holds application transitions, reviewer claims, decisions and audit. Document access uses the private Storage adapter and fail-closed ClamAV. |
| Catalog, services and availability | `modules/catalog` and `non_emergency/catalog_routes.py` own the 38-area catalog, versioned fees, matching and dated availability. The existing demo account requires a development grant on the pinned project. |
| Non-Emergency | `modules/non_emergency` handles a confirmed brief, explicitly selected lawyer, reservations, rescheduling, acceptance and the required-payment gate. |
| Emergency | `modules/emergency` handles opt-in and current presence, targeted requests, expiry and coordination. MapTiler and OSRM adapters, consented GPS and WebRTC signaling stay in this module. |
| Realtime | PostgreSQL publishes private participant invalidations. `src/app/api/urgent-events/route.ts` bridges the channel to the browser. Emergency and case clients retrieve current state from FastAPI after signals or reconnect. |
| Cases, messaging, files and notifications | `modules/cases` owns participant-scoped workspaces, history, messages, read receipts, private case files and notifications. The database opens cases from eligible engagements. |
| Demo finance, reviews and disputes | `modules/finance` owns demo receipts, refunds, commission, earnings, reviews, disputes, restrictions and audit. Professional and demo eligibility remain separate. |
| Admin operations | Verification, restrictions, demo finance, review moderation and disputes have connected operations. The read-only booking and Emergency overview returns recent references and recorded states under an admin-only API. General support, broader metrics and settings remain shells. |

The applied Alembic chain is `0001_baseline` through `0015_demo_lawyer`. The path includes additive tables and indexes, replacements of checks and policies, and the case backfill for eligible engagements. Some downgrades can drop data and are excluded from this verification. No migration was needed for the final QA fixes.

