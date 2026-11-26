# Frontend route registry

The Next.js App Router owns navigation and presentation. Each row lists the screen IDs, canonical route, minimum access, purpose, required data/actions and next destinations. Multiple IDs on a row are views or states. C-series IDs extend the blueprint for shared client surfaces. Every row uses its path as the stable key for route coverage. Business data comes from the [v1 API](api-contracts.md), with provider Auth operations and published content called out directly.

Access codes follow [roles](roles.md). G public, U verified user, C completed client, CP client case participant, L lawyer account, LA approved lawyer, LP lawyer case participant. S staff landing with any staff capability. R verification reviewer, SA account/configuration admin, SC catalog or content capability, SO booking operations, SS support, SF finance, ST audit, SM metrics. Each exact action also requires resource scope and current restriction checks.

Chunk 2 implements the 75 approved paths plus client overview paths C12–C14. Client and lawyer messages and documents are nested under a case reference. Staff bookings and emergency monitoring use separate sections at `/admin/operations#planned` and `/admin/operations#urgent`. Chunk 3 implements the authentication callback, client onboarding, authenticated client dashboard and route access checks. Other business API entries describe later integration.

Chunk 4 connects lawyer signup, onboarding, verification status, approved dashboard and professional activation. The staff verification list and detail routes support queue, claim, evidence download, decisions and review history. Applicants can access onboarding and status before they receive the approved-lawyer role.

All routes show accessible loading, empty, validation, failure and retry states appropriate to the action. Rehydrate by resource ID after refresh, resolve wrong account or missing resource with scoped errors, and preserve only an allowlisted local destination and non-sensitive category through Auth. Intake text, tokens, private contact and exact location stay out of URLs. Stage routes obtain draft IDs from authenticated session state or a read-only ID parameter and fetch authorized data. Missing prerequisites return to the relevant earlier screen. Provider-dependent controls show unavailable or sandbox status. Use request-row contract tests, browser scenarios and state coverage in [testing](testing.md).

## Public

| Screen | Route | Access | Purpose | Required data and actions | Next views |
|---|---|---|---|---|---|
| P01 | `/` | G | Homepage | published content | P02 P03 P06 A01 |
| P02 | `/how-it-works` | G | Service pathways | published content | P03 P06 |
| P03 | `/practice-areas` | G | Search canonical areas | GET /practice-areas | P04 N04 A07 |
| P04 | `/lawyers` | G | Public lawyer directory | GET /lawyers | P05 |
| P05 | `/lawyers/[id]` | G | Public professional profile | GET /lawyers/{id} | A07 N08 |
| P06 | `/urgent-help` | G | Public safety guidance | GET /content/{slug} | A07 J01 |
| P07 | `/fees` | G | Fee explanation | GET /content/{slug} | P04 |
| P08 | `/verification` | G | Verification explanation | GET /content/{slug} | LV01 P04 |
| P09 | `/help` | G | Frequently asked questions | GET /content/{slug} | P11 |
| P10 | `/about` | G | About the platform | GET /content/{slug} | P11 |
| P11 | `/contact` | G | Contact form | POST /support/tickets | P09 |
| P12 | `/legal/[slug]` | G | Published terms, privacy and notices | GET /content/{slug} | P01 |

## Account and client

| Screen | Route | Access | Purpose | Required data and actions | Next views |
|---|---|---|---|---|---|
| A01 | `/auth/signup` | G | Choose account intent | safe return token | A02 LV01 |
| A02 | `/auth/signup/client` | G | Client signup | Auth signup | A03 |
| A03 A09 | `/auth/verify` | G | Verify contact and show confirmation | Auth confirmation | A04 A05 LV02 |
| A04 A10 | `/auth/complete-profile` | U | Submit CNIC and check client verification | GET /me, PATCH /me/profile, GET and PUT /me/client-verification | C01 after approval |
| A05 A07 A08 | `/auth/login` | G | Login and gated or expired return | Auth sign-in | A04 C01 LV02 LO01 AD01 |
| A06 | `/auth/recover` | G | Password recovery | Auth recovery | A05 |
| A03 A06 | `/auth/callback` | G | Exchange callback code | Auth callback | A04 A05 A06 LV02 |
| C01 | `/client/dashboard` | C | Own bookings, urgent requests and cases | GET /client/dashboard | N01 J01 C02 C07 |
| C02 | `/client/cases` | C | Case list | GET /cases | C03 |
| C03 N17 J15 | `/client/cases/[id]` | CP | Private case summary and milestones | GET /cases/{id}, GET /cases/{id}/milestones, GET /cases/{id}/appointments, POST /cases/{id}/complete | C04 C05 C06 C08 |
| C04 | `/client/cases/[id]/messages` | CP | Private conversation | GET /cases/{id}/messages, POST /cases/{id}/messages, PUT /cases/{id}/messages/read | C03 |
| C05 | `/client/cases/[id]/documents` | CP | Private case files | GET /cases/{id}/documents, POST /cases/{id}/documents/upload-intent, POST /documents/{id}/complete, POST /documents/{id}/download | C03 |
| C06 N16 | `/client/payments/[id]` | C | Own checkout, status and refunds | GET /payments/{id}, POST /payments/{id}/refund-request, GET /payments/{id}/refunds | N15 C03 |
| C07 | `/client/settings` | C | Profile, preferences and consent | GET /me, PATCH /me/profile, POST /me/consents | C01 |
| C08 | `/client/support/[id]` | C | Own ticket details | GET /support/tickets/{id} | C09 C03 |
| C09 | `/client/support` | C | Own support queue and create | GET /support/tickets, POST /support/tickets | C08 |
| C10 | `/client/notifications` | C | Own inbox | GET /notifications, PATCH /notifications/{id}/read | N12 J09 C03 |
| C11 | `/client/cases/[id]/feedback` | CP | Review or raise dispute | POST /reviews, POST /cases/{id}/disputes | C03 C08 |
| C12 | `/client/profile` | C | Client profile shell | GET /me, PATCH /me/profile when implemented | C01 C07 |
| C13 | `/client/bookings` | C | Booking overview and separate intake entry points | Planned booking list when implemented | N01 J01 |
| C14 | `/client/payments` | C | Payment overview | Verified payment records when implemented | C06 |

## Planned

| Screen | Route | Access | Purpose | Required data and actions | Next views |
|---|---|---|---|---|---|
| N01 N02 | `/client/non-emergency/start` | C | Start or resume, choose intake method | GET /practice-areas | N03 N04 |
| N03 N04 N05 | `/client/non-emergency/intake` | C | Manual/AI intake and confirmed brief | POST /intakes, GET /intakes/{id}, PATCH /intakes/{id}/brief, POST /intakes/{id}/classify | N06 |
| N06 N07 N18 | `/client/non-emergency/lawyers` | C | Eligible results, compare and recover | GET /search/lawyers | N05 N08 |
| N08 N09 | `/client/non-emergency/lawyers/[id]` | C | Select eligible lawyer and service | GET /lawyers/{id}, GET /search/lawyers | N10 |
| N10 | `/client/non-emergency/appointment` | C | Select a scheduled appointment | GET /non-emergency/available-slots, POST /non-emergency/requests | N11 |
| N11 | `/client/non-emergency/review` | C | Confirm versioned fee, terms and brief | POST /non-emergency/requests, PATCH /non-emergency/requests/{id}, POST /non-emergency/requests/{id}/submit | N12 |
| N12 N13 N14 N15 N16 N18 | `/client/non-emergency/requests/[id]` | C | Pending, decision, reschedule, checkout start, cancellation and recovery | GET /non-emergency/requests/{id}, POST /non-emergency/requests/{id}/reschedule-response, POST /non-emergency/requests/{id}/cancel, POST /payments/intents | N06 C06 N17 |

## Urgent

| Screen | Route | Access | Purpose | Required data and actions | Next views |
|---|---|---|---|---|---|
| J01 J02 | `/client/emergency/start` | C | Start and select urgent category | public safety content and fixed categories | J03 |
| J03 J04 | `/client/emergency/details` | C | Safety, situation and mode | POST /emergency/intakes, PATCH /emergency/intakes/{id} | P06 J05 |
| J05 | `/client/emergency/location` | C | Manual city/area or consented discovery input | GET /emergency/intakes/{id}, PATCH /emergency/intakes/{id} | J06 |
| J06 J12 J13 J16 | `/client/emergency/available-lawyers` | C | Fresh eligible shortlist, no supply and recovery | GET /emergency/available-lawyers | J05 J07 |
| J07 J08 | `/client/emergency/lawyers/[id]` | C | Select lawyer, confirm fee and send | GET /emergency/available-lawyers, POST /emergency/requests | J09 |
| J09 J10 J14 J16 | `/client/emergency/requests/[id]` | C | Decision, explicit retry, cancel and handoff | GET /emergency/requests/{id}, POST /emergency/requests, POST /emergency/requests/{id}/cancel, PATCH /emergency/requests/{id}/location-consent | J06 J11 J15 |
| J11 | `/client/emergency/requests/[id]/tracking` | C | Accepted on-site progress and consent | GET /emergency/requests/{id} | J09 J15 |
| J17 | `/client/emergency/requests` | C | Urgent request history | GET /emergency/requests | J01 J09 |

## Lawyer

| Screen | Route | Access | Purpose | Required data and actions | Next views |
|---|---|---|---|---|---|
| LV01 | `/auth/signup/lawyer` | G | Lawyer account signup | Auth signup | A03 |
| LV02 LV03 LV04 LV05 LV06 | `/lawyer/onboarding` | L | Profile, credentials, evidence and submit | PATCH /lawyer/profile, POST /lawyer/applications, GET /lawyer/applications/{id}, PATCH /lawyer/applications/{id}, POST /lawyer/documents/upload-intent, POST /documents/{id}/complete, POST /lawyer/applications/{id}/submit | LV07 |
| LV07 LV08 LV09 | `/lawyer/verification` | L | Pending, correction or decision | GET /lawyer/verification-status | LV04 LV10 |
| LV10 LO05 | `/lawyer/services` | LA | Listing activation and service management | PATCH /lawyer/profile, GET /lawyer/services, POST /lawyer/services, PATCH /lawyer/services/{id} | LO01 LO06 |
| LO01 | `/lawyer/dashboard` | L | Verification and live workload summary | GET /lawyer/verification-status, scoped request/case lists when eligible | LV07 LO02 LO03 LO07 |
| LO02 | `/lawyer/requests` | LA | Planned request inbox | GET /non-emergency/requests | N13 |
| LO02 N13 | `/lawyer/requests/[id]` | LA | Respond to own targeted planned request | GET /non-emergency/requests/{id}, POST /non-emergency/requests/{id}/accept, POST /non-emergency/requests/{id}/decline, POST /non-emergency/requests/{id}/reschedule, POST /non-emergency/requests/{id}/cancel | LO02 LO07 |
| LO03 | `/lawyer/urgent` | LA | Urgent opt-in and targeted inbox | PUT /emergency/presence, POST /emergency/presence/heartbeat, GET /emergency/requests | LO04 |
| LO04 | `/lawyer/urgent/[id]` | LA | Respond and coordinate approved mode | GET /emergency/requests/{id}, POST /emergency/requests/{id}/accept, POST /emergency/requests/{id}/decline, POST /emergency/requests/{id}/progress, POST /emergency/requests/{id}/sessions, POST /emergency/requests/{id}/cancel, GET /emergency/requests/{id}/location, POST /emergency/requests/{id}/location, POST /emergency/requests/{id}/location-grants, DELETE /emergency/requests/{id}/location-grants/{grantId} | LO03 LO07 |
| LO06 | `/lawyer/calendar` | LA | Own schedule and exceptions | GET /non-emergency/availability, POST /non-emergency/availability, PATCH /non-emergency/availability/{id} | LO03 LO05 |
| LO07 | `/lawyer/cases` | L | Own cases | GET /cases | LO07 detail |
| LO07 | `/lawyer/cases/[id]` | LP | Case, milestones and completion | GET /cases/{id}, GET /cases/{id}/milestones, POST /cases/{id}/milestones, PATCH /cases/{id}/milestones/{milestoneId}, GET /cases/{id}/appointments, POST /cases/{id}/complete | LO07 messages LO07 documents |
| LO07 | `/lawyer/cases/[id]/messages` | LP | Private case messaging | GET /cases/{id}/messages, POST /cases/{id}/messages, PUT /cases/{id}/messages/read | LO07 detail |
| LO07 | `/lawyer/cases/[id]/documents` | LP | Private case files | GET /cases/{id}/documents, POST /cases/{id}/documents/upload-intent, POST /documents/{id}/complete, POST /documents/{id}/download | LO07 detail |
| LO08 | `/lawyer/earnings` | L | Settlements and balances | GET /lawyer/earnings, public profile for published reviews | LO01 |
| LO08 | `/lawyer/settings` | L | Own account and professional settings | GET /me, PATCH /me/profile, GET /lawyer/profile | LO01 |
| LO03 | `/lawyer/notifications` | L | Own inbox | GET /notifications, PATCH /notifications/{id}/read | LO02 LO04 |

## Staff

| Screen | Route | Access | Purpose | Required data and actions | Next views |
|---|---|---|---|---|---|
| AD01 | `/admin/dashboard` | S | Role-filtered landing | GET /me/permissions | authorized AD02–AD12 |
| AD02 AV01 | `/admin/verifications` | R | Assigned and claimable queue | GET /admin/verifications | AD03 |
| AD03 AV02 AV03 AV04 | `/admin/verifications/[id]` | R | Claim, review evidence and decide | GET /admin/verifications/{id}, POST /admin/verifications/{id}/claim, POST /documents/{id}/download, POST /admin/verifications/{id}/decision | AD02 |
| AD16 | `/admin/client-verifications` | SA | Pending client identity queue | GET /admin/client-verifications | AD17 |
| AD17 | `/admin/client-verifications/[id]` | SA | Review client CNIC and record a decision | GET /admin/client-verifications/{id}, POST /admin/client-verifications/{id}/decision | AD16 |
| AD04 | `/admin/users` | SA | Scoped account controls | GET /admin/users | AD04 detail |
| AD04 | `/admin/users/[id]` | SA | Restrictions and privileged grants | GET /admin/users/{id}, POST /admin/users/{id}/restrictions, DELETE /admin/users/{id}/restrictions/{restrictionId}, POST /admin/users/{id}/role-grants, DELETE /admin/users/{id}/role-grants/{grantId} | AD04 list AD09 |
| AD05 | `/admin/catalog` | SC | Catalog mappings and aliases | GET /admin/catalog, PATCH /admin/catalog/{id} | AD09 |
| AD06 | `/admin/operations` | SO | Redacted planned and urgent operations | GET /admin/bookings, GET /admin/emergencies | AD07 |
| AD07 | `/admin/disputes` | SS | Dispute queue and resolution | GET /admin/disputes, PATCH /admin/support/{id} | AD12 |
| AD08 | `/admin/payments` | SF | Reconciliation and refunds | GET /admin/payments, GET /payments/{id}/refunds, POST /admin/refunds/{id}/decision | AD09 |
| AD09 | `/admin/audit` | ST | Scoped audit review | GET /admin/audit | AD01 |
| AD10 | `/admin/settings` | SA | Allowlisted platform policies | GET /admin/settings, PATCH /admin/settings/{id} | AD09 |
| AD11 | `/admin/metrics` | SM | Aggregated metrics | GET /admin/analytics | AD01 |
| AD12 | `/admin/support` | SS | Ticket and review moderation | GET /admin/support, PATCH /admin/support/{id}, POST /admin/reviews/{id}/moderation | AD07 |
| AD12 | `/admin/content` | SC | Policy and guidance revisions | GET /admin/content, PATCH /admin/content/{id} | P06 P12 |
