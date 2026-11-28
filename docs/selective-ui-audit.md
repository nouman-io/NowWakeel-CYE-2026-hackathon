# WakeelNow selective UI audit

## Scope and status

82 page routes inventoried from the App Router. API handlers are excluded. The full visual audit is open. The local browser used isolated fixture responses and did not connect to the deployed service or shared accounts. Repository configuration included a demo account configuration script, but no dedicated test credentials and no approved isolated database were available. Protected routes remain BLOCKED for signed-in verification.

The only changes made during this audit were in `apps/web/src/components/catalog/results.tsx` and `apps/web/src/components/catalog/planned-search.module.css`. The stylesheet is applied only when there is a planned intake ID. Public search and other consumers do not receive the class. Existing uncommitted work from earlier tasks is outside this audit.

| Route | Original issue | Classification | Component/files modified | Browser and responsive results | Functional regression |
| --- | --- | --- | --- | --- | --- |
| /client/non-emergency/lawyers | Default-sized inputs, uneven alignment, and full-width location fieldsets | PARTIAL, filter defect fixed in fixture | SearchFilters and planned-search.module.css | Before/after captures at 1440px and 390px. Responsive grid, aligned controls, and no horizontal overflow. Signed-in audit BLOCKED. | Search retained query, consultation mode and intake ID at both widths. Production build, TypeScript and ESLint passed. |
| / and /auth/login | Approved designs | PASS for baseline preservation | None | Before/after screenshots byte-identical at both widths | Existing routes opened in Chrome |
| /client/dashboard and /client/profile | Approved designs | BLOCKED for signed-in audit | None | Isolated before/after screenshots byte-identical at both widths | Live workflow untested |
| /client/emergency/* | Approved experience | BLOCKED for signed-in audit | None | Real map and live results require authorized location and role fixtures | Live workflow untested |

Screenshots and browser observations are retained in the local temporary folder `wakeelnow-selective-audit`. The fixtures contain no real customer data.

## Phase 1 form polish

| Route | Classification and original defect | Components and files | Browser and functional verification |
| --- | --- | --- | --- |
| /client/non-emergency/lawyers | PARTIAL — large fixed location fieldsets and fee shown in paisa | SearchFilters, planned-search.module.css, PakistanLocationFields and catalog filters | Chrome at 1440 and 390 px. Compact region, dependent division/district selection, and submission of search, mode, city, fee and intake ID verified with fixtures. No overflow. |
| /lawyers | PARTIAL — fee entry exposed backend units | SearchFilters and catalog filters | Chrome verified that PKR 1250.75 resolves to the normalized 125075-paisa filter, and that legacy paisa links display the same PKR amount. |
| /client/non-emergency/appointment | PARTIAL — undersized unaligned date and search controls | Appointment page and planned-search.module.css | Chrome at 1440 and 390 px. Date field measured at least 44 px, lookup kept intake context, and the empty state rendered without overflow. |

Phase 1 captures are in the local temporary folder `wakeelnow-phase1-audit`. Production build, TypeScript and ESLint passed. Signed-in audits with real development accounts remain BLOCKED. No additional forms were certified by these fixture checks.

## Phase 2 client portal

All 29 Client Portal route files were inventoried and inspected for their view and component ownership. The signed-in browser audit remains blocked by the lack of authorized accounts and representative records. Local fixture verification covered these targeted improvements.

| Route | Classification and original defect | Files modified | Browser and regression results |
| --- | --- | --- | --- |
| /client/bookings | PARTIAL — plain empty state and scattered pagination links | Client bookings page and client-records.module.css | Empty state and responsive layout captured at 1440 and 390 px. Populated booking rows reuse the existing list. |
| /client/cases | PARTIAL — native filter and unstructured records | CaseWorkspace and client-records.module.css | Fixture list and filter rendered at both widths with no horizontal overflow. |
| /client/cases/[id] | PARTIAL — plain activity timeline | CaseWorkspace and client-records.module.css | Fixture summary and timeline rendered at both widths. |
| /client/cases/[id]/messages | PARTIAL — plain composer and inline message metadata | CaseWorkspace and client-records.module.css | Fixture message, timestamp and composer checked at both widths. Text entry verified without sending. |
| /client/cases/[id]/documents | PARTIAL — native file input and plain document rows | CaseWorkspace and client-records.module.css | Fixture file row and 44px upload control checked at both widths. Storage and upload processing were not exercised. |
| /client/notifications | PARTIAL — inline timestamps and read state | CaseWorkspace and client-records.module.css | Unread badge, timestamp and existing mark-read action rendered at both widths. No real notification was modified. |
| /client/payments | PARTIAL — plain transaction list | Finance demo PaymentHistory and client-records.module.css | Fixture PKR amount, timestamp, status and detail link rendered at both widths. No payment was submitted. |

Phase 2 before/after captures are in the local temporary folder `wakeelnow-phase2-audit`. Production build, TypeScript, ESLint, and the scoped Chrome checks passed. The visual changes apply to client-facing components. Approved dashboard, profile, onboarding and navigation were left untouched in this phase. Emergency case details keep their existing presentation.

## Route inventory

“Browser smoke” means an anonymous or fixture page was loaded at 1440px and 390px. A smoke check alone does not classify the complete page as premium.

| Route | Classification and evidence |
| --- | --- |
| `/` | PASS — approved baseline matches |
| `/about` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/admin/audit` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/catalog` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/client-verifications` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/client-verifications/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/content` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/dashboard` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/disputes` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/metrics` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/operations` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/payments` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/profile` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/settings` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/support` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/users` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/users/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/verifications` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/admin/verifications/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/auth/complete-profile` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/auth/login` | PASS — approved baseline matches |
| `/auth/recover` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/auth/signup` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/auth/signup/client` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/auth/signup/lawyer` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/auth/verify` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/client/bookings` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/cases` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/cases/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/cases/[id]/documents` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/cases/[id]/feedback` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/cases/[id]/messages` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/dashboard` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/available-lawyers` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/details` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/lawyers/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/location` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/requests` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/requests/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/requests/[id]/tracking` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/emergency/start` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/non-emergency/appointment` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/non-emergency/intake` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/non-emergency/lawyers` | PARTIAL — filter defect fixed and fixture verified; authorized browser audit blocked |
| `/client/non-emergency/lawyers/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/non-emergency/requests/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/non-emergency/review` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/non-emergency/start` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/notifications` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/payments` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/payments/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/profile` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/settings` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/support` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/client/support/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/contact` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/fees` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/help` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/how-it-works` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/lawyer/calendar` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/cases` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/cases/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/cases/[id]/documents` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/cases/[id]/messages` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/dashboard` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/earnings` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/notifications` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/onboarding` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/profile` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/requests` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/requests/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/services` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/settings` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/urgent` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/urgent/[id]` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyer/verification` | BLOCKED — dedicated signed-in access and representative records unavailable |
| `/lawyers` | PASS for the rendered empty-results state — populated results require representative catalog data |
| `/lawyers/[id]` | BLOCKED — representative published lawyer record unavailable in fixture |
| `/legal/[slug]` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/practice-areas` | BLOCKED — desktop rendered; mobile capture was still loading |
| `/urgent-help` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |
| `/verification` | PASS for the rendered state — desktop and mobile browser captures reviewed; no scoped change identified |

### Non-emergency follow-up

Chrome used an isolated local fixture at 1440 px and 390 px. The fixture used synthetic records and browser-intercepted demo refund requests.

| Route | Classification and original issue | Components and source files | Browser, responsive and regression results |
| --- | --- | --- | --- |
| `/client/non-emergency/lawyers` | PARTIAL — missing in-flow filter reset and weak profile affordance | `catalog/results.tsx`, `planned-search.module.css`, `interactive-directory.tsx` | Submitted search, dependent location and fee filters. Reset retained the intake and cleared the search and dependent district. No horizontal overflow at either width. |
| `/client/non-emergency/lawyers/[id]` | PARTIAL — service bullet list, basic link, rounded price display | Route `page.tsx`, `planned-search.module.css`, `catalog/results.tsx`, `lib/catalog/format.ts` | Opened a populated result, verified service selection retained the intake, and checked layout at both widths. |
| `/client/non-emergency/review`, `/client/non-emergency/requests/[id]` | PARTIAL — bare summary, consent and history, rounded quote | `features/non-emergency/booking-ui.tsx` and its CSS module | Checked draft consent, exact PKR quote, responsive layout and rendered history. Live submission and state transitions are BLOCKED pending isolated authenticated access. |
| `/client/non-emergency/appointment` | PASS for fixture empty state | Existing date and slot controls | Date search retained the selected intake. The empty-state screenshots matched the earlier fixture at both widths. Live populated availability is BLOCKED. |
| `/practice-areas`, `/lawyers?area=…` | PARTIAL — cramped catalog actions on narrow devices | `(public)/directory.module.css` | All 38 canonical area cards rendered at both widths, each with a unique link. All 38 filtered URLs opened in the mobile fixture. Populated area-specific directory results remain unverified. |
| `/client/payments/[id]` and demo checkout fee summary | PARTIAL — unstyled refund fields and fee breakdown | `features/finance/demo.tsx`, `client-records.module.css` | Checked refund controls at both widths. The intercepted request converted PKR 12.34 to 1,234 paisa. Live checkout and refunds are BLOCKED. |
| `/client/non-emergency/start`, `/client/non-emergency/intake`, client/lawyer case messaging and lawyer calendar | BLOCKED for a full workflow audit | Source review identified a manual intake rather than a chat-based intake; existing case chat and calendar were retained | Representative signed-in data and workflow verification remain outstanding. |

After captures are in the local temp folder `wakeelnow-non-emergency-audit`. Previous search and approved-screen captures are in `wakeelnow-phase1-audit`. Homepage, login and client dashboard captures matched byte for byte at both widths. The client profile captures differed from the earlier fixture and visual parity remains unverified. Before captures for the populated service, review, request, catalog and refund states are unavailable. The production web build, TypeScript check, lint and six web unit tests passed.

### Emergency module follow-up

The emergency map, address providers, routing and tracking code were reviewed in source and retained. Chrome ran against a read-only local fixture at 1440, 390 and 360 px. All location fields were null, no live advocate markers were provided and the fixture rejected mutation requests.

| Screen or state | Classification and result |
| --- | --- |
| `/client/emergency/start`, `/client/emergency/details`, `/client/emergency/location` | PASS for the rendered intake. Existing map-first layout, address input, category controls, incident fields and radius controls were preserved. Live geocoding, populated address results and GPS are BLOCKED. |
| `/client/emergency/available-lawyers` | PARTIAL. Styled the empty candidate panel in `live-dispatch.tsx` with the existing radius expansion action. The no-results view passed at all three widths. Populated discovery, marker information and the expansion request are BLOCKED without isolated data. |
| `/client/emergency/lawyers/[id]` | PARTIAL. Improved the fee acknowledgement control and displayed exact PKR in the selected service review. Chrome checked the rendered selection, fractional fee and checkbox interaction at all three widths. |
| `/client/emergency/requests` | PARTIAL. Styled the empty request list in `panels.tsx`. Passed at all three widths. |
| `/client/emergency/requests/[id]` | PARTIAL. Added plain-language terminal headings, styled history and improved the existing retry and cancel actions in `panels.tsx`, `cancel-dialog.tsx` and `request-controls.module.css`. Pending, accepted, declined, expired, cancelled and completed states rendered at all widths. Chrome verified initial dialog focus, a 44 px button target and Escape dismissal. Confirming a cancellation and creating the case require isolated accounts. This dialog has no cancellation reason field. |
| `/client/emergency/requests/[id]/tracking` | PASS for the unavailable state. Existing route uses the map, travel milestones and shared live chat. `live-chat.tsx` now labels its composer and announces loading. Live tracking, arrival and messages are BLOCKED. |
| `/lawyer/urgent`, `/lawyer/urgent/[id]` | Existing driver console, map, offer responses and trip UI retained after source review. The shared cancellation dialog receives the same scoped polish. Populated incoming offers, active trips, arrival confirmation and calls are BLOCKED. |
| `/urgent-help` | Existing public safety guidance retained after source review. |
| `/client/cases/[id]`, `/client/cases/[id]/feedback` | Existing case handoff and shared post-assistance feedback retained. There is no dedicated emergency feedback or case creation confirmation route. Populated handoff and feedback submission are BLOCKED. |

The local Chrome captures are in the temp folder `wakeelnow-emergency-audit`. The production web build, TypeScript, lint, and all six web unit tests passed. No real requests, cancellations, calls, or tracking sessions were initiated.

### Lawyer and admin portal follow-up

The [lawyer portal audit](lawyer-ui-audit.md) remains the route-by-route baseline. This pass adds a styled empty state and touch-sized pagination to the existing planned-request list. The booking details, lawyer dashboard, onboarding and emergency maps retain their existing layouts.

| Admin route | Classification and source finding |
| --- | --- |
| `/admin/dashboard` | PASS. Existing administration cards and role-dependent operations links. |
| `/admin/profile` | PASS. Existing account and security sections. |
| `/admin/verifications` | PASS. Incoming and approved tables, dates, status indicators and pagination already styled. |
| `/admin/verifications/[id]` | PASS for rendered review. Existing professional details, protected evidence links and decision controls. |
| `/admin/client-verifications` | PASS. Existing incoming and approved identity queues. |
| `/admin/client-verifications/[id]` | PASS for rendered review. Existing identity details, protected evidence links and decision controls. |
| `/admin/operations` | PASS. Existing responsive planned booking and emergency monitoring tables. |
| `/admin/users` | PARTIAL. Existing restriction records now show the available account name, reference, roles, scope and reason with readable spacing. |
| `/admin/users/[id]` | Placeholder for account detail and role tools. Existing informational screen retained. |
| `/admin/payments` | PARTIAL. Existing transactions and refund requests now have status badges, labeled amounts, dates or references, and separated refund decisions. Finance is demo-only. |
| `/admin/content` | PARTIAL. Existing moderation actions received a labeled multiline reason field with consistent spacing. |
| `/admin/disputes` | PARTIAL. Existing resolution action received the same form treatment. |
| `/admin/audit` | PARTIAL. Existing event details now group actor, subject and reason with responsive wrapping. |
| `/admin/settings` | PASS. Existing settings links and account panels. |
| `/admin/catalog` | Placeholder for catalog operations. Existing informational screen retained. |
| `/admin/metrics` | Placeholder for aggregated metrics. Existing informational screen retained. |
| `/admin/support` | Placeholder for support queue. Existing informational screen retained. |

Admin changes are scoped to `features/finance/demo.tsx` and `restrictions.module.css`. Lawyer changes are scoped to `app/lawyer/requests/page.tsx` and `management.module.css`. The existing operations and disputes routes cover the implemented request and case administration surfaces. There is no dedicated admin case browser or escrow interface.

Chrome rendered all 17 admin routes and the lawyer planned-request list at 1440, 390 and 360 px using isolated browser fixtures. No page-level horizontal overflow was detected. The intercepted demo refund rejection submitted the existing reason and `approve: false` payload. The production web build, TypeScript, lint and six unit tests passed. Before-and-after screenshots of all six modified route views at three widths are bundled in the local temp archive `wakeelnow-admin-audit-screenshots.zip`. The archive contains the updated captures at its root and the baseline captures in its before folder. Real admin mutations, private evidence access, and remaining authenticated lawyer workflows still require authorized isolated accounts.
