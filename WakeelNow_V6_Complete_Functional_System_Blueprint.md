# WAKEELNOW V6 — MASTER SYSTEM ARCHITECTURE & PRODUCT BLUEPRINT

**Version:** V6.0 — architecture baseline  
**Date:** 25 November 2026  
**Status:** Proposed for review. No development has been started under this V6 plan.  
**Audience:** Product owner, Cursor/Codex, backend and frontend engineers, security reviewers.  
**Primary market:** Pakistan. **Primary delivery:** full-stack web application.  
**Source of truth:** This blueprint, the approved workflow rules, database and API contracts, and verified implementation tests.

> **Intent:** Start from zero. Build the complete application architecture, frontend route infrastructure, backend, database, security, end-to-end workflows and test coverage before any later presentation work. The entire system must be functional and coherent. No existing codebase or external reference files are prerequisites.

---

## 1. Product purpose and non-negotiables

WakeelNow helps a Pakistan-based client choose a verified, relevant legal professional for (a) **planned/non-emergency services** or (b) **urgent/emergency legal assistance**. The user chooses the professional. The platform is not a police/rescue service and cannot guarantee lawyer response, safety, legal outcome or availability.

**Hard rules**

1. No inDrive bidding, user-defined fees, competitive proposals or price auction.
2. No Uber-style automatic lawyer assignment or silent lawyer substitution.
3. No Upwork-style post-a-job / proposal marketplace.
4. No static phone-number-only directory as the principal workflow.
5. Client explicitly selects one professional after seeing relevant verified credentials, services, fees and eligibility.
6. Only approved, eligible professionals can receive bookings. Urgent requires additional accepting-now checks.
7. Public safety guidance is available without login. Actual personalized intake, requests, cases and payments require authenticated clients.
8. Honest fees and verifiable availability, ratings, map location, ETA, payment status and professional status; never fabricate live data.
9. AI supports editable intake, not legal decisions, legal outcomes, credential approval or automatic matching bypass.
10. Emergency and non-emergency have **separate route groups, UI components, service modules, APIs, state machines and tests**. Reuse common identity, verification, catalog, storage, cases, payments and notification infrastructure.
11. Implement all user journeys with simple, accessible functional pages, clear error states and reliable API integration; do not defer core functionality.
12. Regulated professional representation, payments, privacy and operational policy require review before real-world production use.

### 1.1 User types

| Role | Main scope | Restrictions |
|---|---|---|
| Guest | Marketing, safety information, practice-area catalog, public profiles | No private intake/booking/cases |
| Client | Signup, planned/urgent help, selected lawyer booking, cases, messaging, payment, support | Own resources only |
| Lawyer applicant | Account, professional application, evidence, status | Not visible/eligible before approval |
| Approved lawyer | Services, schedule, urgent opt-in, targeted requests, assigned cases | No unrelated client data |
| Reviewer | Verify lawyer claims/documents and record decisions | Least-privilege evidence access |
| Support/operator | Assigned tickets, incident and service assistance | Limited auditable case access |
| Finance operator | Payment reconciliations/refund operations | No unneeded case documents |
| Super admin | Explicitly scoped privileged platform operations | High-impact actions audited |

### 1.2 The four applications

```mermaid
flowchart TB
    U[WakeelNow V6] --> P[Public website]
    U --> C[Authenticated client portal]
    U --> L[Lawyer portal]
    U --> A[Admin / reviewer portal]
    C --> N[NON-EMERGENCY]
    C --> E[EMERGENCY]
    N --> S[Shared services]
    E --> S
    L --> S
    A --> S
```

---

## 2. Technology and delivery architecture

| Layer | Decision | Responsibility |
|---|---|---|
| Frontend | Next.js App Router + TypeScript | Accessible UI, route groups, typed client/API integration |
| Frontend functional components | Next.js + React + TypeScript | Forms, navigation, tables, state handling and typed API calls |
| Backend | FastAPI Python modular monolith | Authoritative state transitions, authorization and integrations |
| Primary DB | Supabase-managed PostgreSQL | Durable relational entities, constraints, transactions |
| Auth | Supabase Auth | Sessions, email/password or configured OTP; no duplicate password DB |
| File storage | Private Supabase Storage | Evidence and case documents; signed access where appropriate |
| Realtime | Supabase Realtime + durable server-originated events | Authorized booking/chat/status updates; not source of truth |
| Migrations | Alembic, single authoritative application schema workflow | Reviewed forward migration and rollback procedures |
| Database access | SQLAlchemy + psycopg | Transactions, locks and typed queries |
| Tests | Pytest + Playwright + TypeScript/build checks | Unit, DB/RLS, integration, cross-user E2E and accessibility |
| Map | MapTiler or approved equivalent + geocoding + routing | Actual map functionalization, geocoding, routes and location consent |
| Calling | Configured phone/video provider | Real call sessions when available; no fake connected state |
| AI | Configurable AI provider behind FastAPI | Draft case brief/classification; manual fallback |
| Payments | Provider selected after capability/merchant review | Sandbox-first, verified webhook, no unsupported escrow |
| Operations | Hosting, logging, alerts, backups and secrets management | Safe deployment, recovery and observability |

**Architecture note:** Start with one Next.js app and one FastAPI modular-monolith backend; avoid unnecessary microservices. All portal routes and forms must be operational during development. Separate external-provider adapters from business logic. Choose static hosting versus SSR explicitly based on runtime requirements. Use an appropriate PostgreSQL connection mode and verified TLS.

```mermaid
flowchart TB
  subgraph FE[Next.js web]
    P[Public routes]
    C[Client routes]
    L[Lawyer routes]
    AD[Admin routes]
    AC[Supabase browser Auth client]
  end
  subgraph BE[FastAPI authoritative API]
    IAM[Identity and permissions]
    VER[Lawyer verification]
    CAT[Catalog and intake]
    NE[Non-emergency module]
    EM[Emergency module]
    CASE[Cases, chat, documents]
    FIN[Finance and notifications]
    OPS[Admin and audit]
  end
  P --> CAT
  C --> IAM
  L --> IAM
  AD --> IAM
  C --> NE
  C --> EM
  NE --> CASE
  EM --> CASE
  CASE --> FIN
  IAM --> PG[(Supabase PostgreSQL)]
  VER --> PG
  CAT --> PG
  NE --> PG
  EM --> PG
  CASE --> PG
  FIN --> PG
  AC --> AUTH[Supabase Auth]
  CASE --> STORE[Private Supabase Storage]
  FIN --> RT[Authorized realtime delivery]
  EM --> MAP[Maps / locations]
  FIN --> PAYMENT[Payment provider]
  CAT --> AI[AI provider optional]
```

### 2.1 Domain ownership rules

- **Identity:** user/account/role/consent; never grants lawyer-approved status through self-service.
- **Verification:** professional applications/evidence/reviewer audit and final eligibility.
- **Catalog:** exactly 38 canonical practice areas, aliases, published services, coverage and verified profile data.
- **Non-emergency:** planned intake, slot/appointment, targeted request, reschedule, planned booking state.
- **Emergency:** eight urgent categories, safety, presence/heartbeat, location, targeted urgent attempts, attendance state.
- **Cases:** participant ACL, messages, milestones, documents, engagement records shared by both domains.
- **Finance:** trusted quote snapshot, provider intent, webhooks, refunds, payout status and reviews.
- **Operations:** staff privilege, tickets/disputes, audit, observability and settings.

---

## 3. Fresh project repository and folder contract

Create a new standalone repository. Do not copy an earlier app or blindly recreate a historical route count. Define fresh routes from the complete functional registry and approved V6 requirements.

```text
wakeelnow-v6/
├── README.md
├── AGENTS.md                         # Permanent engineering rules and chunk stop gates
├── .gitignore
├── .env.example                     # Template only; no real secrets
├── apps/
│   └── web/
│       ├── src/
│       │   ├── app/
│       │   │   ├── (public)/
│       │   │   ├── (auth)/
│       │   │   ├── client/
│       │   │   │   ├── dashboard/
│       │   │   │   ├── non-emergency/
│       │   │   │   ├── emergency/
│       │   │   │   ├── cases/
│       │   │   │   └── settings/
│       │   │   ├── lawyer/
│       │   │   └── admin/
│       │   ├── components/
│       │   │   ├── primitives/
│       │   │   ├── layout/
│       │   │   ├── feedback/
│       │   │   └── shared/
│       │   ├── features/
│       │   │   ├── auth/
│       │   │   ├── verification/
│       │   │   ├── catalog/
│       │   │   ├── non-emergency/
│       │   │   ├── emergency/
│       │   │   ├── cases/
│       │   │   ├── payments/
│       │   │   └── admin/
│       │   ├── lib/api/
│       │   ├── lib/auth/
│       │   ├── lib/config/
│       │   ├── styles/
│       │   └── types/
│       ├── public/
│       ├── tests/
│       └── package.json
├── services/
│   └── api/
│       ├── app/
│       │   ├── main.py
│       │   ├── core/                # config, errors, DB, JWT, authorization
│       │   ├── modules/
│       │   │   ├── identity/
│       │   │   ├── verification/
│       │   │   ├── catalog/
│       │   │   ├── non_emergency/
│       │   │   ├── emergency/
│       │   │   ├── cases/
│       │   │   ├── payments/
│       │   │   ├── notifications/
│       │   │   └── admin/
│       │   └── integrations/       # Supabase, maps, AI, communication, finance
│       ├── alembic/
│       ├── tests/
│       └── pyproject.toml
├── contracts/
│   ├── openapi/
│   ├── events/
│   └── permissions/
├── docs/
│   ├── MASTER_BLUEPRINT.md
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── SCREEN_REGISTRY.md
│   ├── ROUTE_MAP.md
│   ├── API_CONTRACTS.md
│   ├── DATABASE_SCHEMA.md
│   ├── AUTHORIZATION_MATRIX.md
│   ├── STATE_MACHINES.md
│   ├── FUNCTIONAL_ACCEPTANCE.md
│   ├── INTEGRATION_MATRIX.md
│   └── IMPLEMENTATION_STATUS.md
└── tests/e2e/
```

**Module interface:** `router → schemas → service → repository → database/integration`. Avoid circular imports or cross-domain direct table writes; use explicit application services/transactions, durable event records and shared contracts. Never create duplicate planned and urgent auth/verification tables.

---

## 4. Global client and access workflows

### 4.1 Authentication and account onboarding

```mermaid
flowchart TD
    G[Public visitor] --> Q{Access public content?}
    Q -->|Yes| PUBLIC[Marketing / safety / catalog / profile preview]
    Q -->|Protected action| AUTH{Authenticated and verified?}
    AUTH -->|No| SIGN[Signup or login]
    SIGN --> VERIFY[Contact verification]
    VERIFY --> PROFILE[Complete minimum client profile]
    AUTH -->|Yes| PROFILE
    PROFILE --> DONE{Profile completed?}
    DONE -->|No| PROFILE
    DONE -->|Yes| DASH[Client dashboard]
    DASH --> PLANNED[Non-emergency entry]
    DASH --> URGENT[Emergency entry]
    DASH --> CASES[Cases / messages / settings]
```

Public safety guidance stays available without authentication; actual lawyer-contact request requires an authenticated client. Authentication provider handles identity proof; FastAPI enforces role, account restrictions and ownership. Return URL must be relative/allowlisted, bounded and safe. Save selected practice area across auth without exposing sensitive legal narrative in URL. No universal CNIC collection for clients.

### 4.2 Lawyer onboarding and human verification

```mermaid
flowchart TD
    A[Lawyer signup and contact verification] --> B[Professional profile]
    B --> C[Bar enrollment / applicable professional eligibility]
    C --> D[Private required evidence documents]
    D --> E[Specialties and service jurisdictions]
    E --> F[Application review]
    F --> G{Required fields and documents complete?}
    G -->|No| C
    G -->|Yes| H[Submit]
    H --> I[Manual reviewer queue]
    I --> J{Reviewer decision}
    J -->|Corrections| D
    J -->|Reject| X[Rejected / restricted]
    J -->|Approve| K[Approved professional]
    K --> L[Configure published services, fees, schedule, coverage]
    L --> M[Activate eligible listing]
    M --> N[Optional urgent accepting-now mode]
```

Do not imply real-time government/Bar Council integration without a verified provider. Verification decisions are auditable; approved does **not** automatically mean available. Court representation permissions and non-advocate service types must be modeled explicitly. Private evidence never goes into public assets.

---

## 5. Separate NON-EMERGENCY product (N family)

**Purpose:** Scheduled/ordinary legal engagements and fixed-scope services. **Discover:** 38-area browse or optional AI intake. **Key invariants:** Client chooses lawyer, selected service and appropriate appointment/booking terms; only targeted selected lawyer accepts/declines/reschedules; policy-controlled payment and case activation.

```mermaid
flowchart TD
    A[Authenticated client] --> B[Non-emergency home]
    B --> C{Discovery method}
    C -->|AI| D[Describe issue and answer clarifiers]
    D --> E[Edit and confirm brief]
    C -->|Manual| F[Browse 38 practice areas]
    E --> G[Eligibility-aware lawyer list]
    F --> G
    G --> H[Compare profile, services and fees]
    H --> I[Client selects lawyer]
    I --> J[Select published service and assistance mode]
    J --> K[Choose available appointment or permitted request mode]
    K --> L[Confirm brief, quote, terms and consent]
    L --> M[Submit targeted request]
    M --> N{Selected lawyer response}
    N -->|Decline/expire| G
    N -->|Reschedule| O[Client evaluates proposed time]
    O --> K
    N -->|Accept| P[Confirm under booking policy]
    P --> Q{Payment required before start?}
    Q -->|Yes| R[Verified provider checkout]
    R --> S{Confirmed payment?}
    S -->|No| T[Pending / recover / cancel]
    S -->|Yes| U[Authorized case workspace]
    Q -->|No| U
    U --> V[Milestones, chat, documents, completion]
    V --> W[Review, receipt or support]
```

### 5.1 Planned booking validation

The server validates authenticated client, completed required brief, eligible verified lawyer, jurisdiction/scope, published active service, trusted quote snapshot, service mode, valid slot or permitted direct request, capacity, cancellation rules and consent. Browser navigation cannot bypass submission preconditions. Exclusive slots need DB-enforced conflict prevention and atomic transition. The case exists/activates only when trusted engagement/payment conditions are fulfilled. All statuses are recoverable after refresh.

### 5.2 Planned booking states

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> REQUESTED
    REQUESTED --> ACCEPTED
    REQUESTED --> DECLINED
    REQUESTED --> EXPIRED
    REQUESTED --> RESCHEDULE_PROPOSED
    RESCHEDULE_PROPOSED --> REQUESTED
    ACCEPTED --> CONFIRMED
    CONFIRMED --> ACTIVE: policy requirements satisfied
    CONFIRMED --> PAYMENT_REQUIRED: prepayment required
    PAYMENT_REQUIRED --> ACTIVE: verified payment
    ACTIVE --> COMPLETED
    REQUESTED --> CANCELLED
    CONFIRMED --> CANCELLED
    ACTIVE --> DISPUTED
```

**Payments are a separate state machine**: booking being ACCEPTED does not mean money was paid. Never automatically switch lawyers. Appointment calendar/scheduling lives solely under `non_emergency` domain.

---

## 6. Separate EMERGENCY product (J family)

**Purpose:** Time-sensitive legal assistance, not official emergency response. **Discover:** 8 urgency categories; phone/video/on-site service; location/consent-aware matching with verified professionals **accepting now**. **Client chooses a specific lawyer**. Physical danger: immediate public official emergency guidance without login.

### 6.1 Eight urgent categories

1. Police & Arrest
2. Property & Eviction
3. Family Safety & Protection
4. Court & Deadlines
5. Accident & Liability
6. Business & Regulatory
7. Cybercrime & Digital Threats
8. Other Urgent Matters

Map each category to permitted practice eligibility using admin-maintained rules; these eight are **not** the same taxonomy as 38 general legal areas.

```mermaid
flowchart TD
    A[Client enters Emergency] --> B[Eight-category selection]
    B --> C[Urgent situation and safety questions]
    C --> D{Immediate physical danger?}
    D -->|Yes| SAFE[Official emergency-service guidance]
    D -->|Continue legal help| E[Phone / video / on-site]
    E --> F[City / service area / consented meeting location]
    F --> G[Filter approved, eligible, fresh accepting-now lawyers]
    G --> H{Any eligible available?}
    H -->|No| NONE[No lawyers: retry, widen, switch to consult]
    NONE --> G
    H -->|Yes| LIST[Map/list with truthful profile, pricing and availability]
    LIST --> SELECT[Client selects exactly one lawyer]
    SELECT --> REVIEW[Review fee, terms, location sharing]
    REVIEW --> SEND[Targeted request to selected lawyer]
    SEND --> REPLY{Lawyer response before expiry}
    REPLY -->|Declined/expired| LIST
    REPLY -->|Accepted| CONN[Confirmed assistance mode]
    CONN --> REM[Phone/video contact]
    CONN --> ONS[Consented on-site coordination]
    REM --> CASE[Authorized case workspace]
    ONS --> CASE
    CASE --> CLOSE[Finish/review/support]
```

### 6.2 Availability and location rules

Eligibility = admin-approved account + relevant licensed category and service + court/jurisdiction/service-area eligibility + chosen mode + urgent opt-in + **fresh heartbeat** + current capacity + not suspended/busy/incompatible. Return no result rather than fictitious supply. Track each targeted request attempt and its expiry. No broadcast of confidential intake to all candidate lawyers. Coarse discovery may be used before acceptance; precise client location should be shared with selected lawyer only after consent and appropriate acceptance. GPS denied → manual city/address. Tracking starts only for on-site, after consent, and must support stop/revoke/stale/unavailable states. Do not claim ETA without actual location+route data.

### 6.3 Emergency states

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SEARCHING
    SEARCHING --> LAWYER_SELECTED
    LAWYER_SELECTED --> PENDING_ACCEPTANCE
    PENDING_ACCEPTANCE --> ACCEPTED
    PENDING_ACCEPTANCE --> DECLINED
    PENDING_ACCEPTANCE --> EXPIRED
    PENDING_ACCEPTANCE --> CANCELLED
    DECLINED --> SEARCHING
    EXPIRED --> SEARCHING
    ACCEPTED --> CONFIRMED
    CONFIRMED --> ACTIVE
    ACTIVE --> COMPLETED
    CONFIRMED --> CANCELLED
```

On-site progress is a **separate substate** (`PREPARING → EN_ROUTE → ARRIVED → IN_SESSION`) and is not the booking state. Acceptance and cancellation races must be atomic; request expiry is server authoritative. No hidden auto-retry that selects a different lawyer.

### 6.4 Realtime acceptance transaction

```mermaid
sequenceDiagram
    participant C as Client
    participant API as FastAPI
    participant DB as PostgreSQL
    participant RT as Realtime
    participant L as Selected lawyer
    C->>API: Submit request (selected lawyer)
    API->>DB: Validate eligibility, create pending attempt
    DB-->>API: Committed pending request
    API-->>C: Pending request ID
    API->>RT: Private request event
    RT-->>L: Urgent request alert
    L->>API: Accept/decline
    API->>DB: Atomic authorization and state update
    DB-->>API: Committed result
    API->>RT: Private status event
    RT-->>C: Updated status
    C->>API: GET authoritative current state on refresh
```

---

## 7. Canonical legal area catalog

Exactly **38 canonical areas** ("All Practice Areas" is a filter, not an area). Store immutable slug + display name; aliases for English, Urdu and Roman Urdu; categories may be updated only under admin-managed versioning and reviewed migrations.

| # | Practice area | # | Practice area |
|---:|---|---:|---|
| 1 | Anti-Narcotics | 20 | Human Rights |
| 2 | Anti-Terrorism | 21 | Immigration Law |
| 3 | Arbitration & Mediation | 22 | Inheritance & Succession |
| 4 | Banking & Finance | 23 | Insurance Claims |
| 5 | Banking Recovery & Finance Cases | 24 | Intellectual Property |
| 6 | Child Custody & Guardianship | 25 | Juvenile Justice |
| 7 | Civil Litigation | 26 | Local Government & Municipal Law |
| 8 | Competition Law | 27 | Media & Defamation |
| 9 | Constitutional Law | 28 | Medical Negligence |
| 10 | Consumer Protection | 29 | Motor Vehicle Accident Claims |
| 11 | Cooperative Societies | 30 | NAB & Anti-Corruption |
| 12 | Corporate Law | 31 | Negotiable Instruments (Cheque Cases) |
| 13 | Criminal Law | 32 | Property & Real Estate |
| 14 | Customs & Trade Law | 33 | Public Interest Litigation |
| 15 | Cyber Law | 34 | Rent & Tenancy Disputes |
| 16 | Domestic Violence | 35 | Service Matters |
| 17 | Election Law | 36 | Tax Law |
| 18 | Employment & Labour | 37 | Wakf & Trust Law |
| 19 | Environmental Law | 38 | Family Law |

Note: category legal definitions, representation eligibility and evidence requirements must be reviewed with relevant Pakistan legal/Bar Council experts. Search aliases must not alter canonical IDs.

---

## 8. Complete screen registry contract

**These IDs represent required product workflows.** Treat them as the functional screen checklist. A screen may be a route, nested panel or distinct application state. Every screen must connect to real behavior before completion.

### 8.1 Public screens P01–P12

| ID | Screen | Main content |
|---|---|---|
| P01 | Marketing homepage | Hero, planned/urgent CTA, service explanation, trust and footer |
| P02 | How it works | Both service pathways |
| P03 | 38-area catalog | Search, filters, category handoff |
| P04 | Public lawyer directory | Public profiles and general discovery |
| P05 | Public professional profile | Public credentials, service previews and CTA |
| P06 | Emergency legal help information | Safety first and public guidance |
| P07 | Services/fees explanation | Transparent pricing principles |
| P08 | Verification and trust | How credential checks are performed |
| P09 | FAQs / help | Self-service support |
| P10 | About | Mission and platform positioning |
| P11 | Contact | Contact/support entry |
| P12 | Privacy / terms / notices | Required policy pages |

### 8.2 Client auth A01–A10

| ID | Screen | Required state |
|---|---|---|
| A01 | Account choice/signup entry | Client/lawyer distinction |
| A02 | Client registration | Validated inputs |
| A03 | Email/OTP verification | Real provider, resend/expired |
| A04 | Basic profile | Completion and errors |
| A05 | Login | Authenticated session |
| A06 | Password/account recovery | Safe reset |
| A07 | Authentication gate | Preserve safe return target |
| A08 | Restricted/expired session | Reauthenticate |
| A09 | Registration success | Authentic confirmed state |
| A10 | Profile completion/recovery | Interrupted onboarding |

### 8.3 Lawyer onboarding LV01–LV10

| ID | Screen | Required state |
|---|---|---|
| LV01 | Lawyer registration | Contact auth |
| LV02 | Identity/profile | Draft |
| LV03 | Enrollment/eligibility | Validated |
| LV04 | Evidence upload | Private storage |
| LV05 | Specialties/jurisdiction | Selection |
| LV06 | Review application | Preconditions |
| LV07 | Submitted/pending | Status |
| LV08 | Changes requested | Correct evidence |
| LV09 | Approval/rejection result | Reasons/status |
| LV10 | Activation setup | Approved-only |

### 8.4 Non-emergency N01–N18

| ID | Screen | Main function |
|---|---|---|
| N01 | Planned legal-help entry | Start planned path |
| N02 | AI/manual choice | Choose intake method |
| N03 | AI intake | Issue entry and clarifiers |
| N04 | Manual practice areas | Browse/search |
| N05 | Case brief | Editable confirmation |
| N06 | Search results | Eligibility-aware list |
| N07 | Filters/compare | Client choice aid |
| N08 | Professional profile | Credentials/fees |
| N09 | Choose service | Published scope |
| N10 | Appointment and mode | Real availability |
| N11 | Review and consent | Quote and terms |
| N12 | Submitted/pending | Await chosen lawyer |
| N13 | Lawyer decision | Accept/decline |
| N14 | Reschedule proposal | Client decision |
| N15 | Booking confirmed | Real confirmed state |
| N16 | Applicable checkout | Payment as required |
| N17 | Case entry | Authorized workspace |
| N18 | Cancel/no-results/recovery | Error and alternate choice |

### 8.5 Emergency J01–J16

| ID | Screen | Main function |
|---|---|---|
| J01 | Urgent entry | Map/list-assisted start |
| J02 | Category | Eight urgent types |
| J03 | Situation/safety | Critical details |
| J04 | Assistance mode | Phone/video/on-site |
| J05 | Service location | City/manual/GPS consent |
| J06 | Accepting-now shortlist | Truthful map/list |
| J07 | Selected lawyer detail | Verified profile and fees |
| J08 | Review and send | Targeted request |
| J09 | Pending response | Expiry/cancel |
| J10 | Accepted | Mode and next steps |
| J11 | Consent-based on-site tracking | Live data only |
| J12 | No lawyers available | Honest recovery |
| J13 | Expand area/change mode | Search retry |
| J14 | Cancel urgent request | Reason and status |
| J15 | Case workspace | Shared authorized case |
| J16 | Errors/recovery | Offline, decline, expiry |

### 8.6 Lawyer operations LO01–LO08

| ID | Screen | Main function |
|---|---|---|
| LO01 | Lawyer dashboard | Real summary |
| LO02 | Planned requests | Accept/decline/reschedule |
| LO03 | Urgent alert | Targeted request |
| LO04 | Urgent accepted/progress | On-site or remote coordination |
| LO05 | Published services/prices | Approved-only management |
| LO06 | Availability/calendar | Planned slots + separate urgent opt-in |
| LO07 | Active cases | Private workspace |
| LO08 | Earnings/reviews/settings | Real records |

### 8.7 Existing verification AV01–AV04 + admin AD01–AD12

AV01–AV04 are verification workflow subviews mapped into AD02/AD03, not separate duplicate admin product flows. Proposed admin destinations: AD01 Overview; AD02 verification queue; AD03 evidence/decision; AD04 account controls; AD05 service catalog; AD06 booking/urgent operations; AD07 safety/disputes; AD08 finance; AD09 audit; AD10 platform settings; AD11 metrics; AD12 support/content.

**Screen totals:** 78 core logical functional specifications (P 12 + A 10 + LV 10 + N 18 + J 16 + LO 8 + AV 4), plus 12 admin destinations. Distinct loading, empty, error and confirmation states do not require independent top-level routes.

---

## 9. V6 route contract (semantic; finalize with API contracts)

| Portal | Prefix | Example paths |
|---|---|---|
| Public | `/` | `/`, `/how-it-works`, `/practice-areas`, `/lawyers`, `/lawyers/[slug]`, `/urgent-help`, `/help`, `/legal/*` |
| Auth | `/auth` | `/auth/signup`, `/auth/login`, `/auth/verify`, `/auth/recover`, `/auth/complete-profile` |
| Client | `/client` | `/client/dashboard`, `/client/cases`, `/client/settings` |
| **Planned** | `/client/non-emergency` | `/start`, `/intake`, `/lawyers`, `/services`, `/review`, `/requests/[id]` |
| **Urgent** | `/client/emergency` | `/start`, `/category`, `/details`, `/location`, `/available-lawyers`, `/requests/[id]` |
| Lawyer | `/lawyer` | `/onboarding`, `/verification`, `/dashboard`, `/requests`, `/urgent`, `/calendar`, `/cases` |
| Admin | `/admin` | `/dashboard`, `/verifications`, `/users`, `/disputes`, `/payments`, `/audit` |

Every route must record a screen ID, authorized role, data contract, prerequisite steps, possible transitions, empty/loading/error states, and end-to-end test ID. Deep links cannot bypass backend conditions. Public catalog handoff must preserve the selected category safely through authentication.

---

## 10. Database schema and core relationships

### 10.1 Identity and authorization

- `user_profiles`: UUID identity (`auth.users`), display name, contact preferences, status, timestamps.
- `role_assignments`: identity, role, scope, grantor, effective/revoked timestamps. No self-granted admin.
- `client_profiles`: identity, city, language, onboarding state; no default mandatory CNIC.
- `consent_records`: identity, purpose, policy version, timestamp, revoke time where applicable.
- `account_restrictions`: reason/category, actor, active period and audit.
- `audit_events`: actor, action, resource, timestamp, event metadata without unnecessary confidential payload.

### 10.2 Lawyers and verification

- `lawyer_profiles`, `credential_claims`, `verification_applications`, `verification_documents`, `verification_decisions`, `reviewer_assignments`, `lawyer_practice_areas`, `service_areas`, `service_offerings`, `service_fee_versions`, `regular_schedules`, `schedule_exceptions`.
- Separate planned scheduling from `urgent_presence`, `urgent_opt_ins`, `capacity_holds` and optional consented location history.

### 10.3 Intakes, booking and emergency

- `legal_intakes`, `intake_answers`, `case_briefs`, `search_events`, `match_decisions`.
- **Planned:** `planned_booking_requests`, `planned_reservations`, `reschedule_proposals`, `planned_booking_events`, `planned_cancellations`.
- **Urgent:** `emergency_intakes`, `emergency_requests`, `emergency_request_attempts`, `emergency_status_events`, `attendance_events`, `location_grants`, `location_updates` (short retention).
- `request_idempotency` with unique actor/operation/key and request hash to protect retries.

### 10.4 Shared case/financial infrastructure

- `cases`, `case_participants`, `case_milestones`, `messages`, `message_reads`, `documents`, `document_permissions`, `appointments`, `case_deliverables`.
- `payment_intents`, `payment_events`, `financial_ledger_entries`, `invoices`, `refund_requests`, `payout_records`, `reviews`, `support_tickets`, `disputes`, `notifications`, `notification_delivery_attempts`, `outbox_events`.

```mermaid
erDiagram
    USER_PROFILES ||--o| CLIENT_PROFILES : has
    USER_PROFILES ||--o| LAWYER_PROFILES : has
    USER_PROFILES ||--o{ ROLE_ASSIGNMENTS : granted
    LAWYER_PROFILES ||--o{ VERIFICATION_APPLICATIONS : submits
    VERIFICATION_APPLICATIONS ||--o{ VERIFICATION_DOCUMENTS : includes
    VERIFICATION_APPLICATIONS ||--o{ VERIFICATION_DECISIONS : reviewed_by
    LAWYER_PROFILES ||--o{ SERVICE_OFFERINGS : publishes
    PRACTICE_AREAS ||--o{ LAWYER_PRACTICE_AREAS : classifies
    LAWYER_PROFILES ||--o{ LAWYER_PRACTICE_AREAS : selects
    CLIENT_PROFILES ||--o{ PLANNED_BOOKING_REQUESTS : requests
    CLIENT_PROFILES ||--o{ EMERGENCY_REQUESTS : requests
    LAWYER_PROFILES ||--o{ PLANNED_BOOKING_REQUESTS : receives
    LAWYER_PROFILES ||--o{ EMERGENCY_REQUEST_ATTEMPTS : receives
    CASES ||--o{ CASE_PARTICIPANTS : authorizes
    CASES ||--o{ MESSAGES : contains
    CASES ||--o{ DOCUMENTS : contains
    CASES ||--o{ CASE_MILESTONES : tracks
    CASES ||--o{ PAYMENT_INTENTS : may_charge
    PAYMENT_INTENTS ||--o{ PAYMENT_EVENTS : records
    CASES ||--o{ REVIEWS : may_have
    CASES ||--o{ SUPPORT_TICKETS : may_raise
```

**Integrity requirements:** UUID primary keys; timezone-aware timestamps; FK/unique/check constraints; money stored as integral minor units or fixed decimal, currency explicit; consistent enums/checks; legal published quote snapshot at submission; exclusive appointment DB constraints, transactional state changes, correct indexing and pagination. Link a shared case to an explicitly validated planned **or** emergency source without ambiguous mutable polymorphic IDs. The precise relational approach must be decided before migrations.

### 10.5 Migration and RLS policy

Use **Alembic only** for application schema, seed data and controlled RLS migrations; use Supabase-maintained Auth/Storage schemas without interfering with provider ownership. Never run broad `drop_all`, `reset`, or production-destructive migrations. Verify isolated test DB has Supabase-compatible schemas when testing identity constraints/RLS; plain PostgreSQL alone cannot test all Supabase Auth paths. Direct browser Supabase access needs strict RLS; FastAPI privileged DB access always enforces service-layer authorization. Limit service-role keys to trusted server contexts.

---

## 11. Authentication, roles and security model

```mermaid
sequenceDiagram
  participant U as Browser
  participant AUTH as Supabase Auth
  participant API as FastAPI
  participant DB as PostgreSQL
  U->>AUTH: Signup / sign-in / verify
  AUTH-->>U: Session with verified access token
  U->>API: Bearer access token + request
  API->>API: Verify JWT signature, issuer, audience, exp
  API->>DB: Read authoritative roles/account status
  DB-->>API: Allowed permissions and restrictions
  API->>DB: Authorized resource operation
  API-->>U: Scoped response or 401/403
```

- Public guest cannot access personalized lawyer request/case endpoints.
- An ordinary client may view/update own profile and own cases only.
- Lawyer applicant can view own application but cannot publish or accept until approval.
- Approved lawyers can act on assigned requests/cases, never any request by ID guessing.
- Reviewers/admins receive granular permissions; least-privilege evidence access and audit.
- Client-controlled role and profile fields are ignored for authorization.
- Login/OTP/resend must be abuse-limited; no fixture OTP in production. Email provider limits and recovery redirects are configured and tested.
- Storage buckets private; signed URLs short-lived, access checked per object; validate scan/type/size, document retention and revocation.
- Precise location only when needed and consented; never broadcast to entire shortlist.
- Payment webhooks verify provider signature, idempotency, amount/currency and authoritative booking mapping.
- Errors and logs sanitize credentials and confidential legal narrative.

### 11.1 Permission matrix (indicative)

| Operation | Guest | Client | Applicant lawyer | Approved lawyer | Reviewer | Admin |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Public catalog | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Protected intake/request | — | Own | — | — | — | — |
| Own account/profile | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| Submit lawyer verification | — | — | Own | Own revisions | — | — |
| Decide verification | — | — | — | — | Assigned | Authorized |
| Receive targeted booking | — | — | — | Eligible only | — | — |
| Case messages/docs | — | Own cases | — | Assigned cases | — | Explicit support permission |
| See identity evidence | — | — | Own | Own | Assigned | Explicit privileged |
| Process finance/disputes | — | Request own support | — | Relevant payouts | — | Authorized operator only |

---

## 12. API route contract (proposed v1)

**Shape:** JSON typed request/response, versioned `/api/v1`, bearer auth, problem-style errors, validation, pagination, `Idempotency-Key` where sensitive, server timestamps, stable IDs and documented state machine transitions. The exact endpoint names are a contract proposal to approve before writing code. `POST /.../accept` is for authorized selected lawyer only.

### 12.1 Infrastructure, identity, verification

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/health` | Process liveness |
| GET | `/api/v1/ready` | DB/service readiness, sanitized errors |
| GET | `/api/v1/me` | Current identity and profile |
| PATCH | `/api/v1/me/profile` | Own allowed fields |
| GET | `/api/v1/me/permissions` | Authoritative role capabilities |
| POST | `/api/v1/me/consents` | Versioned consent record |
| GET | `/api/v1/client/dashboard` | Real user-scoped dashboard |
| POST | `/api/v1/lawyer/applications` | Lawyer draft |
| PATCH | `/api/v1/lawyer/applications/{id}` | Own draft/corrections |
| POST | `/api/v1/lawyer/applications/{id}/submit` | Precondition-validated submission |
| POST | `/api/v1/lawyer/documents/upload-intent` | Approved private upload |
| GET | `/api/v1/admin/verifications` | Reviewer queue |
| POST | `/api/v1/admin/verifications/{id}/decision` | Audited approve/reject/changes |

Use **Supabase Auth SDK/provider** for signup/sign-in/recovery/refresh; don't create duplicate password endpoints in FastAPI.

### 12.2 Catalog and discovery

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/practice-areas` | Canonical catalog |
| GET | `/api/v1/lawyers` | Public approved eligible profiles |
| GET | `/api/v1/lawyers/{id}` | Approved professional detail |
| GET | `/api/v1/lawyer/services` | Owned services |
| POST/PATCH | `/api/v1/lawyer/services` | Published service CRUD (versioned fee) |
| POST | `/api/v1/intakes` | Draft intake |
| PATCH | `/api/v1/intakes/{id}/brief` | Edit/confirm |
| POST | `/api/v1/intakes/{id}/classify` | Optional AI classification |

### 12.3 **Non-emergency domain API** — separate

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/non-emergency/slots` | Valid planned slots |
| POST | `/api/v1/non-emergency/requests` | Targeted planned request draft |
| POST | `/api/v1/non-emergency/requests/{id}/submit` | Validate brief/service/slot/fee |
| GET | `/api/v1/non-emergency/requests/{id}` | Authorized current state |
| POST | `/api/v1/non-emergency/requests/{id}/accept` | Selected lawyer only |
| POST | `/api/v1/non-emergency/requests/{id}/decline` | Selected lawyer only |
| POST | `/api/v1/non-emergency/requests/{id}/reschedule` | Proposed appointment |
| POST | `/api/v1/non-emergency/requests/{id}/cancel` | Policy-based cancellation |

### 12.4 **Emergency domain API** — separate

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/emergency/intakes` | Start urgent intake |
| PATCH | `/api/v1/emergency/intakes/{id}` | Category/details/mode/location |
| GET | `/api/v1/emergency/available-lawyers` | True accepting-now eligible shortlist |
| POST | `/api/v1/emergency/requests` | Targeted urgent request |
| GET | `/api/v1/emergency/requests/{id}` | Authoritative status |
| POST | `/api/v1/emergency/requests/{id}/accept` | Selected lawyer only |
| POST | `/api/v1/emergency/requests/{id}/decline` | Selected lawyer only |
| POST | `/api/v1/emergency/requests/{id}/cancel` | Idempotent cancellation |
| POST | `/api/v1/emergency/presence/heartbeat` | Urgent-mode freshness |
| POST | `/api/v1/emergency/requests/{id}/progress` | Authorized attendance update |
| POST | `/api/v1/emergency/requests/{id}/location` | Consent-restricted tracking |

### 12.5 Shared cases, financial and staff APIs

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/cases` | Authorized list |
| GET | `/api/v1/cases/{id}` | Participant-only detail |
| GET/POST | `/api/v1/cases/{id}/messages` | Private message history/send |
| GET | `/api/v1/cases/{id}/documents` | Authorized document listing |
| POST | `/api/v1/cases/{id}/documents/upload-intent` | Private file upload |
| POST | `/api/v1/cases/{id}/complete` | Policy-based completion |
| GET | `/api/v1/notifications` | Private inbox |
| POST | `/api/v1/payments/intents` | Trusted quote → provider intent |
| GET | `/api/v1/payments/{id}` | Payment status |
| POST | `/api/v1/payments/webhooks/{provider}` | Signed provider webhook |
| POST | `/api/v1/payments/{id}/refund-request` | Authorized refund request |
| GET | `/api/v1/lawyer/earnings` | Actual financial records |
| POST | `/api/v1/reviews` | Verified completed-service review |
| GET | `/api/v1/admin/users` | Authorized account operations |
| GET | `/api/v1/admin/disputes` | Assigned cases/complaints |
| GET | `/api/v1/admin/audit` | Authorized audit viewer |

---

## 13. Code-first full application implementation contract

**Implementation order:** Complete foundational structure and real backend services, build the functional React pages and portal routes alongside each domain, connect actual APIs, and pass full end-to-end tests. A functional page is a real navigation/form/action surface, not a static placeholder. Never mark a page complete because it merely returns HTTP 200.

```mermaid
flowchart TD
  B[Approved system and domain contracts] --> S[Repository skeleton and module boundaries]
  S --> DB[DB migrations and core identity]
  DB --> API[FastAPI endpoints and business state machines]
  API --> FE[React routes, forms and typed API client]
  FE --> INT[Real multi-user integration tests]
  INT --> CHECK{Acceptance tests pass?}
  CHECK -->|No| FIX[Repair behavior, permissions or validation]
  FIX --> INT
  CHECK -->|Yes| DONE[Functional module accepted]
```

### 13.1 Functional frontend engineering

- Develop page groups for public, client, lawyer and admin; client `non-emergency` and `emergency` must remain distinct.
- Provide clear forms, buttons, dialogs, route transitions, data tables and status information using straightforward accessible markup.
- Make all form submit actions call real backend APIs; disable only while awaiting valid operations, and show request errors.
- Use typed clients, query/state management, schema validation and explicit authenticated-loading states.
- Keep server-side ownership and role checks authoritative even when the frontend guards a route.
- Recover persisted state after reload; maintain idempotency for retries; handle stale server responses.
- Include desktop and mobile functional usability and keyboard access from the start, without making unrelated presentation polish a dependency.

### 13.2 Functional acceptance metrics

For each module, require: successful API request and persisted database state; invalid input rejected; unauthorized request rejected; status transition validated; concurrency tested; complete client and lawyer/admin end-to-end path; refresh/reconnect recovery; explicit failure states; no invented availability or money movement. Review HTTP logs, persisted rows and actual assertions, not just evidence or route availability.

### 13.3 Route registry record fields

`screen_id, title, portal, canonical_route, required_role, prerequisite_state, actions, backend_api, database_entities, loading_state, error_state, recovery_behavior, automated_tests, implementation_status`.

### 13.4 Shared code boundaries

- Browser Auth and API client live in shared frontend infrastructure; no duplicate login logic per portal.
- Domain-specific frontend actions and server endpoints live with their respective domain modules.
- Common case and finance services are invoked through typed interfaces from both service domains.
- Never call privileged Supabase database endpoints directly from public browser code.
- Maintain accurate OpenAPI response models and generated or synchronized frontend types.

---

## 14. Shared case lifecycle, communication and payment

```mermaid
flowchart TD
  N[Accepted planned booking] --> G[Validate policy/payment gate]
  E[Accepted urgent engagement] --> G
  G --> C[Create/activate authorized case]
  C --> M[Secure messages]
  C --> D[Private document exchange]
  C --> A[Appointments / service progress]
  M --> K[Completion decision]
  D --> K
  A --> K
  K --> R[Receipt / review / support / dispute]
```

- `cases` should not be independently created from arbitrary client input; link to a confirmed trusted source engagement.
- Messages identify sender from verified token, check participation, support ordered persistence, unread and reconnect.
- Documents are private by default; visible/downloadable only with scoped rights; signed access short-lived, malware/size/type validation.
- Notifications are durable events + delivery attempts; transient realtime failure does not roll back committed booking.
- Cancellation/reschedule/refund/dispute remain governed by published terms and audit trails.

### 14.1 Payment state and webhook

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> REQUIRES_ACTION
  REQUIRES_ACTION --> PROCESSING
  PROCESSING --> CAPTURED
  PROCESSING --> FAILED
  CAPTURED --> REFUND_PENDING
  REFUND_PENDING --> REFUNDED
  REFUND_PENDING --> REFUND_FAILED
```

Payment status is authoritative only after verified provider evidence. Handle duplicate and out-of-order webhooks, idempotency, amount/currency mismatch, reconciliation, refunds, payout status. Select provider after actual Pakistan merchant/sandbox capabilities are checked. Do **not** claim escrow or in-platform custody without suitable regulated arrangement. Phone/video, SMS and push notifications must use actual configured providers, or remain honestly unavailable in the demo.

---

## 15. Infrastructure APIs: when credentials are needed

| Phase | Service | Keys/config | Is it required to write architecture? |
|---|---|---|---|
| Foundation | Supabase | Project URL, publishable key, PostgreSQL DSN; CA/TLS where configured | No; needed to connect/run |
| Identity | Supabase Auth | Auth email config, approved redirects and test inbox, SMS provider only for phone OTP | No |
| Lawyer verification | Supabase Storage | Private bucket policies, size/type checks | No |
| Discovery | AI provider | Server-only key if AI enabled; manual fallback mandatory | No |
| Planned | Scheduling | Internal DB only; calendar provider not required initially | No |
| Emergency | Maps | MapTiler map key if selected, geocoding and routing services, restricted browser key | No |
| Emergency | Realtime | Supabase authorized private subscriptions | No |
| Emergency | Calls/video | Actual configured provider, optional until approved | No |
| Cases | Notifications | Email/SMS provider, only when external delivery enabled | No |
| Finance | Payments | Sandbox merchant credentials/webhook secret, provider support verified | No |
| Deployment | Hosting/monitoring | Secret manager, TLS, DNS, error tracking, backups | No |

**Map distinction:** A map tile API displays a map; geolocation requires client/lawyer device permission and live location publishing; geocoding resolves user-readable places; routing computes path/distance and ETA under actual traffic assumptions. MapTiler key alone does not provide complete inDrive-like tracking. OSRM may supply routes, subject to suitable hosting, usage policy and availability; do not use public demo endpoints as a guaranteed production backend. Protect precise lawyer/client coordinates and consent.

---

## 16. Complete error, safety and edge-state implementation

| Scenario | Expected safe behavior |
|---|---|
| Wrong/expired OTP | Error/resend within abuse limits; not accepted as verified |
| Session expired | Reauthenticate and safely preserve intended navigation |
| AI unavailable | Manual intake with 38-area catalog |
| No eligible lawyer | Honest no-result state; do not fabricate or auto-assign |
| Pending/suspended lawyer | No listing/booking or urgent alerts |
| Lawyer heartbeat stale | Remove accepting-now eligibility |
| Lawyer declines/timeout | Client may select another lawyer |
| Two clients reserve same slot | One valid capacity/transaction result |
| Duplicate booking click/retry | Idempotency prevents duplicates |
| Request cancelled during accept | Atomic legal transition; one result |
| Map/GPS denied | Manual city/address selection |
| Location tracking stale/withdrawn | Stop and show last-known status with clear age only if authorized |
| Payment gateway timeout | Pending state; no fabricated success or duplicate charge |
| File scan or upload failure | Quarantine/retry, no unauthorized access |
| Message realtime disconnected | Fetch canonical persisted history on reconnect |
| Case dispute | Auditable restricted support workflow |
| Admin overrides | Scoped permission, reason and audit event |
| Data deletion or retention request | Apply documented privacy/legal retention rules |

---

## 17. Test plan, observability and quality gates

### 17.1 Test-driven delivery

For each chunk use RED (write failing behavior test), GREEN (minimal implementation), REFACTOR, then relevant full regression. Use repository-supported commands, no invented pass claims. Maintain isolated Supabase-compatible test Auth environment as needed; a plain PostgreSQL instance may be insufficient for Supabase Auth/RLS integration testing.

### 17.2 Required test suites

- Unit: business validation, eligibility, money, role guards, state machines.
- Integration: SQL constraints, migrations, transactions, Storage, Auth, provider fakes, RLS.
- Security negative: forged identity, wrong lawyer, wrong case, stale availability, replay/idempotency, webhook forgery, unauthorized file/location.
- Browser E2E: genuine signup, professional approval, planned client/lawyer booking, urgent client/lawyer concurrent sessions, payments sandbox, case chat and documents.
- functional: identical functional requirements baseline viewport, components, colors, icons, interaction evidence.
- Responsive/accessibility: 1440/1024/390, keyboard, focus, ARIA, reduced motion, overflow, contrast.
- Performance/reliability: agreed measured targets after baseline, load/resilience on critical API endpoints.

### 17.3 Canonical end-to-end acceptance scenarios

1. Guest → email signup/verify → profile → client dashboard → logout/login.
2. Lawyer applicant → valid proofs → submit → reviewer approve → activate appropriate services.
3. Client planned intake → selected verified lawyer → service/time → request → lawyer accept → payment policy → authorized case.
4. Planned decline/reschedule, slot conflict, cancellation and unpaid payment gate.
5. Client urgent category/details/mode/location → accepting-now eligible list → choose one → lawyer private alert → accept → real status → supported assistance.
6. Urgent no supply, declined/expired, stale heartbeat, consent denial and cancel/accept race.
7. Confirmed case → messages and documents restricted to participants → completion/review/dispute.
8. Reviewer/admin privileges correctly restricted; confidential records not exposed.
9. Provider sandbox payment succeeds/fails/pends based on verified events, never fake redirect.

### 17.4 Observability and operations

Structured logs with request/correlation IDs and PII redaction; error monitoring; latency/saturation alerts; realtime queue/outbox retries; DB backups and restore exercises; rate limiting; secrets/credential rotation; dependency audit; migration approval/rollback; privacy retention; incident contacts and launch checklist. Hosting selection and realistic cost/limits are deployment-stage decisions.

---

## 18. Development roadmap — specification only; implementation starts after approval

| Chunk | Implementation focus | Required acceptance evidence |
|---|---|---|
| 0 | Architecture freeze: repo modules, route registry, role matrix, ERD, API contracts, state diagrams, credentials inventory | Approved architecture document, consistent dependency graph |
| 1 | Fresh repo scaffold, Next.js routing, FastAPI foundation, Supabase env, Alembic, test harness and CI | Both servers boot; database connectivity; clean migration verification; tests pass |
| 2 | All portal and domain route skeletons, typed API client, functional navigation and shared forms | Routes exist, access map is correct, form/HTTP contract tests pass |
| 3 | Supabase Auth, client registration, login, sessions, profiles, roles and access gates | Real signup/login/verified session/403 tests and browser flows |
| 4 | Lawyer onboarding, evidence upload, review queue, decisions, activation eligibility | Applicant → reviewer → approved tests with private storage protections |
| 5 | Exactly 38 areas, lawyer profiles, services, published fees, coverage, search and optional AI intake | Hard eligibility filters, edit-brief/manual fallback, real DB results |
| 6 | **NON-EMERGENCY ONLY**: full intake, lawyer choice, service and slot, request, reschedule, acceptance and booking lifecycle | Client↔lawyer booking E2E, concurrency and payment-gate state tests |
| 7 | **EMERGENCY ONLY**: 8 categories, safety, consented location, available lawyers, targeted urgent acceptance, realtime and attendance | Fresh presence, targeted user selection, retries, cancellation races, private realtime tests |
| 8 | Shared cases, messaging, documents, appointments, notifications and completion | Cross-user ACL, case creation, upload and realtime E2E |
| 9 | Payments/refunds/earnings/reviews, staff operations, complaints and audit | Sandbox webhooks, financial idempotency, privileged workflow tests |
| 10 | System-wide security, compliance checks, monitoring, CI, backup/recovery and integration acceptance | Full cross-user workflows, regression, hardening and deployment readiness |

**Critical sequencing:** All frontend routes and core backend infrastructure are created early. Each subsequent domain chunk completes **both frontend functionality and backend logic together**. Chunk 10 is for system-wide verification and hardening, not for building missing basic workflows. Final operational readiness is assessed only after provider-backed features have been verified or honestly listed as unavailable.

### 18.1 Mandatory completion report for each chunk

Each report must include: (a) files changed, (b) migrations created and where applied, (c) API contracts/endpoints, (d) functional routes connected, (e) role checks, (f) actual test commands and results, (g) required credentials/provider integrations, (h) known bugs/blockers, (i) preservation of prior working flows, (j) stop pending approval.

### 18.2 Cross-chunk implementation constraints

1. Never use a production DB for destructive tests; maintain an isolated Supabase-enabled test environment for Auth/RLS.
2. Migrations through a single authoritative Alembic application schema history; audit Supabase-managed schemas before modification.
3. Preserve logical independence of planned versus urgent booking state machines and endpoints.
4. Do not allow a browser-provided amount, role, lawyer approval, availability or request status to override trusted backend state.
5. Run new RED/GREEN/refactor tests and relevant regressions per behavior. Integration tests must verify final persisted state, not only HTTP 200.
6. Require explicit approval between chunks, especially before external integrations, live charges, migrations or rollout.

---

## 19. Open implementation decisions

The following must be decided at the specific integration boundary, not guessed:

1. Existing Supabase project versus new isolated development/test environment; actual Auth confirmation delivery and test inbox access.
2. SMS authentication later or initial email/password/confirmation; exact contact verification policy.
3. Service area and jurisdiction validation, credential evidence standards and reviewer process in Pakistan.
4. Booking fee/deposit policy; lawyer response expiration and scheduling conflict policy.
5. Map/geocoder/router provider, supported live location consent, stale data and tracking expiry rules.
6. Voice/video service capability and authorized contact sharing.
7. AI provider, minimum-data transmission and case-brief editing/fallback.
8. Payment provider capabilities, legal funds custody constraints, refund and payout procedures.
9. Privacy/retention, audit and emergency-safety policies; regulatory and legal review before production.
10. Hosting strategy, database backups, observability, alerting and incident recovery.

**Implementation honesty:** A requirement written here is not evidence of a working service. Mark provider-dependent features `implemented and tested`, `sandbox only`, `blocked`, or `not implemented` based on actual verification.

---

## 20. Blueprint sign-off and next step

Review this complete functional architecture, database ERD, route and API registries, two independent service workflows, role matrix and the chunk table. Once approved, start **Chunk 0 — architecture freeze and project contract**. Then build a fresh source tree in Chunk 1. No code is claimed to exist until independently tested. Do not copy old source or skip required input/state checks for convenience.

**Status:** V6 functional blueprint ready for approval; implementation not started. All listed API endpoints and database entities are planned contracts until completed and tested.

**END — WAKEELNOW V6 COMPLETE FUNCTIONAL SYSTEM BLUEPRINT**
