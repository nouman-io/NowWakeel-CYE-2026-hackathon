# REST API contract

All paths below use the `/api/v1` prefix. IDs in braces are UUIDs except provider and slug (configured allowlists). JSON uses camelCase, UTC RFC 3339 instants and upper snake case enums. A question mark suffix means optional or nullable in a response, optional in a request. Unmarked fields are required. Reject unknown input keys. PATCH accepts a nonempty subset, with null allowed only on optional fields. List endpoints accept `cursor?:text, limit?:int` (default 20, range 1–100) with opaque, scope- and filter-bound cursors. Success is 200 by default, 201 for newly created resources, 202 for asynchronous provider or scan operations where no terminal result is known, and 204 for Empty. IDs and sender/actor fields come from validated sources.

Chunk 1 implements `GET /health` and `GET /ready`. Success for either is 200 with `{"status":"OK"}`. Health checks process liveness. Readiness executes `SELECT 1` and returns 503 with `application/problem+json` and code `DATABASE_UNAVAILABLE` on an absent configuration or connection/query failure. The API assigns `X-Request-Id` and correlates it with structured logs. All other business paths remain design contracts.

Chunk 3 also implements `GET /me`, `PATCH /me/profile`, `GET /me/permissions`, `POST /me/consents` and `GET /client/dashboard`. Verified email and an active account are required. The dashboard also requires a completed client profile and the client role. Profile writes accept only known fields and derive ownership from the verified token. Initial profile completion requires name, city, language, and acceptance of development terms `v6-development-1`. Consent retries for the same version return the same acceptance record.

Chunk 4 verification accepts applications from verified, active identities. `GET /lawyer/applications/me` and `GET /lawyer/verification-status` return the owner's application or null. Creation is idempotent per identity. Application edits, submission, claim and decision carry the current integer `version` in JSON. A stale version or invalid transition returns 409. Staff queue results expose summary fields until the reviewer claims the application. The implemented queue uses `limit` and `offset`.

Chunk 5 implements `GET /practice-areas`, `GET /lawyers`, `GET /lawyers/{id}`, `GET/POST /lawyer/services`, `PATCH /lawyer/services/{id}`, planned intake create/read/brief update, `GET /search/lawyers`, and planned availability list/create/update and slot reads under `/non-emergency`. The catalog uses immutable slugs and fixed sequential IDs. Search filters are `q`, `area` (slug), `city`, `jurisdiction`, `mode`, `maxFeeMinor`, `available`, `limit` and `offset`. The planned endpoint uses the area from the confirmed owned intake. Fees are PKR integer minor units. Service and window updates currently send full editable fields and the previous version. Planned slots describe available windows without taking a reservation. Unconfigured AI classification returns 503.

`POST /lawyer/documents/upload-intent` accepts `{applicationId,kind,mime,size}` and returns `{documentId}`. Declare the file size in bytes and send the matching bytes and MIME type to `PUT /lawyer/documents/{id}/content`. Both endpoints reject sizes above 20 MiB (20,971,520 bytes) with HTTP 413 and `DOCUMENT_TOO_LARGE`. `GET /verification/documents/{id}` serves an attachment through the API to the owner or the assigned active reviewer. Storage and scanner outages return 503. `POST /lawyer/profile/activate` requires an active, approved lawyer and enables the profile flag. Service listings are outside Chunk 4.

Guest means public. All other actors require bearer JWT and [resource permissions](roles.md). Signed provider endpoints validate raw body and provider headers independently. Supabase Auth supplies signup, confirmation, login/logout, refresh and password recovery. Use standard problem JSON `{type:string,title:string,status:int,code:string,requestId:string,errors?:[{field:string,code:string}]}`. Common errors are 400 malformed or bad cursor, 401 session invalid, 403 privilege denied, 404 resource outside visibility or missing, 409 invalid state/capacity/expiry/stale quote/in-flight retry, 412 version mismatch, 422 field validation or key reused with changed payload, 429 rate limit, 503 dependency unavailable. Use 428 if a required version precondition is absent. Never return sensitive details in problems.

**K** requires `Idempotency-Key` scoped to actor, operation and target, with a canonical request hash. Claim and commit with the domain write. Changed payload returns 422 and in-flight duplicates return 409 with bounded retry guidance. Reauthorize before replay. Persist keys for the longest policy retry horizon. Provider effects use a stable merchant reference and independent provider idempotency key. **V** requires `If-Match` from a versioned representation. Lock the resource and validate state before updating, including any resource capacity or eligibility changes. Versioned representations return ETag and updated version. Server owns financial values, attendance state, identity and eligibility.

## Infrastructure and identity

| Method and path | Actor | Input | Output | Rules |
|---|---|---|---|---|
| `GET /health` | guest | `-` | `Health` | process liveness |
| `GET /ready` | guest | `-` | `Health` | 503 if required DB unavailable |
| `GET /me` | user | `-` | `Me` | authoritative roles and restrictions |
| `PATCH /me/profile` | user | `ProfileInput` | `Me` | allowlisted fields |
| `GET /me/permissions` | user | `-` | `Permissions` | current capabilities |
| `POST /me/consents` | user | `ConsentInput` | `Consent` | policy version and purpose |
| `GET /client/dashboard` | client | `-` | `Dashboard` | Own recent request and case IDs and states, plus unread notifications. Returns at most 51 records per workflow for the 50+ display. |

## Verification and services

| Method and path | Actor | Input | Output | Rules |
|---|---|---|---|---|
| `GET /lawyer/profile` | lawyer | `-` | `LawyerProfile` | own professional profile |
| `PATCH /lawyer/profile` | lawyer | `LawyerInput (partial)` | `LawyerProfile` | publication and intake eligibility recalculated |
| `POST /lawyer/applications` | applicant | `-` | `Application` | one open draft |
| `GET /lawyer/applications/{id}` | applicant | `-` | `Application` | own application |
| `PATCH /lawyer/applications/{id}` | applicant | `ApplicationInput` | `Application` | draft or correction only |
| `POST /lawyer/applications/{id}/submit` | applicant | `-` | `Application` | K V required evidence clean |
| `GET /lawyer/verification-status` | lawyer | `-` | `Application?` | own latest application |
| `POST /lawyer/documents/upload-intent` | applicant | `UploadInput` | `UploadIntent` | K parent is editable application |
| `GET /admin/verifications` | reviewer | `?status:VerificationState?` | `Page<ApplicationSummary>` | scoped queue with redacted summaries |
| `GET /admin/verifications/{id}` | reviewer | `-` | `ClaimableApplication` | assigned evidence scope, summary only if claimable |
| `POST /admin/verifications/{id}/claim` | reviewer | `-` | `Application` | K V atomic unassigned claim in scope |
| `POST /admin/verifications/{id}/decision` | reviewer | `DecisionInput` | `Application` | K V assigned reviewer and reason |
| `GET /practice-areas` | guest | `?q:text?` | `Page<Area>` | canonical and alias search |
| `GET /lawyers` | guest | `?areaId:uuid?,city:text?,q:text?` | `Page<Professional>` | public projection |
| `GET /lawyers/{id}` | guest | `-` | `Professional` | public projection by UUID |
| `GET /lawyer/services` | approved lawyer | `-` | `Page<Service>` | own offerings |
| `POST /lawyer/services` | approved lawyer | `ServiceInput` | `Service` | K owns profile and eligible scope |
| `PATCH /lawyer/services/{id}` | approved lawyer | `ServiceInput (partial)` | `Service` | V new immutable fee version for fee/scope changes |
| `GET /search/lawyers` | client | `?intakeId:uuid,city:text?,mode:Mode?` | `Page<Professional>` | confirmed owned brief and live eligibility |
| `POST /intakes` | client | `IntakeInput` | `Intake` | K planned intake |
| `GET /intakes/{id}` | client | `-` | `Intake` | own draft and brief |
| `PATCH /intakes/{id}/brief` | client | `BriefInput` | `Intake` | V only client confirms |
| `POST /intakes/{id}/classify` | client | `-` | `BriefInput` | K opt-in, draft suggestion, 503 if unavailable |

## Non-emergency

| Method and path | Actor | Input | Output | Rules |
|---|---|---|---|---|
| `GET /non-emergency/available-slots` | client or selected lawyer | `?serviceId:uuid,startsFrom:instant,startsBefore:instant,mode:text?,requestId:uuid?` | `{items:Slot[]}` | duration-aligned capacity; a selected lawyer may use requestId for alternatives |
| `GET /non-emergency/availability` | approved lawyer | `-` | `Page<Schedule>` | own schedule |
| `POST /non-emergency/availability` | approved lawyer | `ScheduleInput` | `Schedule` | K validates range, capacity and exceptions |
| `PATCH /non-emergency/availability/{id}` | approved lawyer | `ScheduleInput (partial)` | `Schedule` | V preserve existing commitments |
| `POST /non-emergency/requests` | client | `PlannedInput` | `PlannedRequest` | K creates draft and server prices offered version |
| `GET /non-emergency/requests` | client or approved lawyer | `?view:client or lawyer,limit:int?,offset:int?` | `Page<PlannedRequest>` | owner or targeted party only |
| `GET /non-emergency/requests/{id}` | client or approved lawyer | `-` | `PlannedRequest` | lawyer may view after submit, scoped fields |
| `POST /non-emergency/requests/{id}/submit` | client | `SubmitInput` | `PlannedRequest` | K V quote, consent, hold and eligibility |
| `POST /non-emergency/requests/{id}/accept` | target lawyer | `{version:int}` | `PlannedRequest` | K V locks hold and confirms under policy |
| `POST /non-emergency/requests/{id}/decline` | target lawyer | `{version:int}` | `PlannedRequest` | K V release hold |
| `POST /non-emergency/requests/{id}/reschedule` | target lawyer | `ProposalInput` | `PlannedRequest` | K V new slot hold and expiry |
| `POST /non-emergency/requests/{id}/reschedule-response` | client | `ProposalResponse` | `PlannedRequest` | K V atomic proposal decision |
| `POST /non-emergency/requests/{id}/cancel` | client or target lawyer | `{version:int,reason:text}` | `PlannedRequest` | K V enforce policy and release capacity |
| `POST /non-emergency/requests/{id}/complete` | target lawyer | `{version:int}` | `PlannedRequest` | K V active appointment after its end time |
| `GET /non-emergency/requests/{id}/handoff` | participant | `-` | `{bookingId,clientId,lawyerId,serviceId,feeVersionId,status}` | 409 until the payment policy permits handoff |

Chunk 6 mutations accept a UUID `Idempotency-Key`. Existing requests carry the current `version` in the JSON body. Draft input is `{intakeId,lawyerId,serviceId,windowId,startsAt,mode}`. Submit input is `{version,feeVersionId,termsVersion,agreed}`. Rescheduling sends `{version,windowId,startsAt,mode}`, and the client response sends `{version,accept}`. A draft can be cancelled and replaced. Draft creation derives the price and duration from the published service. Direct or immediate requests remain unavailable until a supported commitment policy is defined.

## Emergency

| Method and path | Actor | Input | Output | Rules |
|---|---|---|---|---|
| `POST /emergency/intakes` | client | `UrgentIntakeInput` | `UrgentIntake` | eight-category and mode validation |
| `GET /emergency/intakes/{id}` | client | `-` | `UrgentIntake` | own intake |
| `PATCH /emergency/intakes/{id}` | client | `UrgentIntakeInput + {version}` | `UrgentIntake` | changes do not alter submitted attempts |
| `GET /emergency/available-lawyers` | client | `?intakeId:uuid,lawyerId?:uuid,serviceId?:uuid` | `UrgentQuote[]` | fresh presence, appropriate mode and eligibility |
| `GET /emergency/availability` | approved lawyer | `-` | `Presence` | own urgent availability |
| `POST /emergency/availability` | approved lawyer | `{accepting,categories,modes}` | `Presence` | explicit opt-in for chosen modes and categories |
| `POST /emergency/presence/heartbeat` | approved lawyer | `-` | `Presence` | server time, opt-in required, rate limited |
| `POST /emergency/requests` | client | `UrgentRequestInput` | `UrgentRequest` | K explicit choice, consent and fee version |
| `GET /emergency/requests` | client or approved lawyer | `?view:client or lawyer,offset?:int` | `Page<UrgentSummary>` | no private situation or meeting details in lists |
| `GET /emergency/requests/{id}` | client or approved lawyer | `-` | `UrgentRequest` | same scope |
| `POST /emergency/requests/{id}/accept` | target lawyer | `{version}` | `UrgentRequest` | target match, freshness, lock and capacity |
| `POST /emergency/requests/{id}/decline` | target lawyer | `{version}` | `UrgentRequest` | target match |
| `POST /emergency/requests/{id}/cancel` | client or accepted lawyer | `{version}` | `UrgentRequest` | pending cancellation is client only |
| `POST /emergency/requests/{id}/progress` | accepted lawyer | `{version,step}` | `UrgentRequest` | validated on-site order or remote completion |
| `PATCH /emergency/requests/{id}/location-consent` | client | `{version}` | `UrgentRequest` | revoke meeting access immediately |
| `GET /emergency/requests/{id}/handoff` | participant | `-` | `{requestId,clientId,lawyerId,feeVersionId,status}` | active or completed assistance |

Urgent intakes require category, situation, mode and city. On-site also requires district, meeting address and explicit consent, with optional coordinate pair. Request creation takes a UUID `Idempotency-Key` and `{intakeId,intakeVersion,lawyerId,serviceId,feeVersionId,agreed}`. The same creation endpoint handles a new explicit selection after decline or expiry. Private Realtime messages indicate a refresh. FastAPI provides the request data after authorization. In-app phone/video sessions, geocoding, routing, map tiles, and consented live positioning require provider integrations.

## Shared private workspace

| Method and path | Actor | Input | Output | Rules |
|---|---|---|---|---|
| `GET /cases` | user | `-` | `Page<Case>` | participant only |
| `GET /cases/{id}` | case actor | `-` | `Case` | staff has explicit assignment and scope |
| `GET /cases/{id}/messages` | participant | `-` | `Page<Message>` | case sequence cursor |
| `POST /cases/{id}/messages` | participant | `MessageInput` | `Message` | K server sender and sequence |
| `PUT /cases/{id}/messages/read` | participant | `ReadInput` | `ReadInput` | monotonic cursor, own marker |
| `GET /cases/{id}/documents` | case actor | `-` | `Page<Document>` | document visibility subset |
| `POST /cases/{id}/documents/upload-intent` | participant | `UploadInput` | `UploadIntent` | K permitted file metadata and case state |
| `POST /documents/{id}/complete` | uploader | `-` | `Document` | K check object metadata, then quarantine/scan |
| `POST /documents/{id}/download` | file reader | `-` | `Download` | renew ACL and clean-state checks |
| `DELETE /documents/{id}` | file manager | `ReasonInput` | `Empty` | K retention and audit policy |
| `GET /cases/{id}/milestones` | case actor | `-` | `Page<Milestone>` | case scope |
| `POST /cases/{id}/milestones` | assigned lawyer | `MilestoneInput` | `Milestone` | K active case |
| `PATCH /cases/{id}/milestones/{milestoneId}` | assigned lawyer | `MilestoneInput (partial)` | `Milestone` | V legal progression |
| `GET /cases/{id}/appointments` | case actor | `-` | `Page<Slot>` | read projection, planned schedule owned upstream |
| `POST /cases/{id}/complete` | participant | `-` | `Case` | K V completion and acknowledgment |
| `GET /notifications` | user | `-` | `Page<Notice>` | recipient only |
| `PATCH /notifications/{id}/read` | user | `-` | `Notice` | idempotent own read |
| `POST /realtime/subscriptions` | user | `SubscriptionInput` | `Subscription` | scope-gated topic allowance |

## Finance and operations

The prototype uses the implemented `/demo-checkout/{kind}/{id}`, `/demo-payments`, `/lawyer/demo-earnings` and `/admin/demo-finance` routes. FastAPI OpenAPI describes the implemented endpoints. Provider payment and support-ticket rows below are blueprint entries for future integrations.

| Method and path | Actor | Input | Output | Rules |
|---|---|---|---|---|
| `GET /admin/operations` | admin | `-` | `Operations` | Up to 50 recent records per workflow. Includes ID, recorded state, and planned start time or Emergency category. |
| `POST /payments/intents` | client | `PaymentInput` | `Payment` | K eligible engagement, derive amount, one open intent |
| `GET /payments/{id}` | payer or finance | `-` | `Payment` | provider-derived state |
| `POST /payments/webhooks/{provider}` | signed provider | `ProviderEvent` | `Empty` | raw signature, replay and amount checks |
| `POST /payments/{id}/refund-request` | payer | `ReasonInput` | `Refund` | K captured only, available refund balance |
| `GET /payments/{id}/refunds` | payer or finance | `-` | `Page<Refund>` | own or scoped |
| `GET /lawyer/earnings` | lawyer | `-` | `Page<Earning>` | settlement and ledger projection |
| `POST /reviews` | client | `ReviewInput` | `Review` | K completed own case, one author review |
| `POST /support/tickets` | user or guest | `TicketInput` | `Ticket` | K public contact is rate limited and minimal |
| `GET /support/tickets` | user | `-` | `Page<Ticket>` | own tickets |
| `GET /support/tickets/{id}` | user | `-` | `Ticket` | owner |
| `POST /cases/{id}/disputes` | participant | `ReasonInput` | `Ticket` | K V legal state and active-dispute uniqueness |
| `GET /admin/users` | admin | `?q:text?,status:text?` | `Page<Account>` | explicit identity permission |
| `GET /admin/users/{id}` | admin | `-` | `Account` | scoped identity projection |
| `POST /admin/users/{id}/restrictions` | admin | `RestrictionInput` | `Account` | K require privilege and reason |
| `DELETE /admin/users/{id}/restrictions/{restrictionId}` | admin | `ReasonInput` | `Account` | K audited revoke |
| `POST /admin/users/{id}/role-grants` | super admin | `RoleGrantInput` | `Permissions` | K audited scoped grant |
| `DELETE /admin/users/{id}/role-grants/{grantId}` | super admin | `ReasonInput` | `Permissions` | K audited revoke |
| `GET /admin/bookings` | operator | `?status:PlannedState?` | `Page<PlannedRequest>` | redacted scoped read |
| `GET /admin/emergencies` | operator | `?status:UrgentState?` | `Page<UrgentRequest>` | redacted scoped read |
| `GET /admin/disputes` | support | `?status:TicketState?` | `Page<Ticket>` | assigned or scoped queue |
| `GET /admin/support` | support | `?status:TicketState?` | `Page<Ticket>` | assigned or scoped queue |
| `PATCH /admin/support/{id}` | support | `TicketUpdate` | `Ticket` | V assignment and resolution permissions; dispute outcome requires case resolution scope |
| `GET /admin/payments` | finance | `?status:PaymentState?` | `Page<Payment>` | finance scope |
| `POST /admin/refunds/{id}/decision` | finance | `DecisionInput` | `Refund` | K V approval limits and ledger |
| `GET /admin/audit` | auditor | `?resourceId:uuid?,from:instant?,to:instant?` | `Page<Audit>` | redacted, scope-limited |
| `GET /admin/settings` | admin | `-` | `Page<Config>` | allowlisted non-secret settings |
| `PATCH /admin/settings/{id}` | admin | `ConfigInput` | `Config` | V audit, versioned operational policy |
| `GET /admin/catalog` | catalog admin | `-` | `Page<Area>` | reference versions |
| `PATCH /admin/catalog/{id}` | catalog admin | `CatalogInput` | `Area` | V aliases/mappings only, canonical IDs unchanged |
| `GET /admin/content` | content admin | `-` | `Page<Content>` | policy and public guidance revisions |
| `PATCH /admin/content/{id}` | content admin | `ContentInput` | `Content` | V approval and audit |
| `GET /content/{slug}` | guest | `-` | `Content` | published approved revision only |
| `GET /admin/analytics` | analytics admin | `?from:instant,to:instant` | `Metrics` | aggregated counts only |
| `POST /admin/reviews/{id}/moderation` | support | `DecisionInput` | `Review` | K V reason and scoped access |

## Types

```text
uuid, instant, int, bool, text are scalars; date is YYYY-MM-DD
Page<T> {items:T[], nextCursor:text?}
Record {id:uuid, version:int, updatedAt:instant}
Money {amountMinor:int[0..9007199254740991], currency:ISO4217}
Mode = PHONE | VIDEO | ON_SITE
Health {status:OK|UNAVAILABLE}
Me {id:uuid, displayName:text?, city:text?, language:text?, verified:bool, profileComplete:bool, permissions:Permissions}
Permissions {roles:text[], capabilities:text[], restricted:bool, bookingsRestricted:bool}
ProfileInput {displayName:text?, city:text?, language:text?, contactPreferences:text[]?}
ConsentInput {purpose:text, policyVersion:text, granted:bool}
Consent = Record + ConsentInput
Dashboard {planned:PlannedRequest[], urgent:UrgentRequest[], cases:Case[], unread:int}
LawyerInput {displayName:text, bio:text, languages:text[], listingEnabled:bool}
LawyerProfile = Record + LawyerInput + {eligibilityStatus:PENDING|APPROVED|SUSPENDED|REVERIFICATION_REQUIRED}
ApplicationInput {enrollmentRef:text, authority:text, credentialClaims:ClaimInput[], documentIds:uuid[]}
ClaimInput {areaId:uuid, jurisdictionCode:text, representationScope:text}
Application = Record + {state:VerificationState, input:ApplicationInput?, decisionReason:text?}
ApplicationSummary = Record + {state:VerificationState, assignedToCurrentReviewer:bool}
ClaimableApplication = ApplicationSummary or Application when assigned
DecisionInput {decision:APPROVE|REJECT|REQUEST_CHANGES, reason:text}
ReasonInput {reason:text}
UploadInput {parentId:uuid, filename:text, mediaType:text, bytes:int, sha256:text}
UploadIntent {documentId:uuid, uploadUrl:text, expiresAt:instant}
Download {url:text, expiresAt:instant}
Document = Record + {filename:text, mediaType:text, bytes:int, state:DocumentState}
Area {id:uuid, slug:text, name:text, aliases:text[]}
Professional {id:uuid, slug:text, name:text, bio:text, languages:text[], areaIds:uuid[], services:Service[], acceptingNow:bool?}
ServiceInput {name:text, scope:text, areaId:uuid, coverageCodes:text[], modes:Mode[], fee:Money, durationMinutes:int, published:bool}
Service = Record + ServiceInput + {feeVersionId:uuid}
IntakeInput {areaId:uuid?, narrative:text?}
BriefInput {areaId:uuid, summary:text, confirmed:bool}
Intake = Record + IntakeInput + {brief:BriefInput?}
Slot {id:uuid, startsAt:instant, endsAt:instant, mode:Mode}
ScheduleInput {kind:REGULAR|EXCEPTION, weekday:int?, startLocal:text?, endLocal:text?, startsAt:instant?, endsAt:instant?, timezone:text, mode:Mode, available:bool}
Schedule = Record + ScheduleInput
PlannedInput {intakeId:uuid, lawyerId:uuid, serviceId:uuid, feeVersionId:uuid, mode:Mode, slotId:uuid?}
SubmitInput {feeVersionId:uuid, termsVersion:text}
ProposalInput {slotId:uuid}
ProposalResponse {proposalId:uuid, accepted:bool}
Proposal {id:uuid, slotId:uuid, expiresAt:instant}
PlannedRequest = Record + {state:PlannedState, lawyerId:uuid, mode:Mode, fee:Money, slot:Slot?, proposal:Proposal?, expiresAt:instant?, engagementId:uuid?, caseId:uuid?}
UrgentIntakeInput {category:UrgentCategory, summary:text, immediateDanger:bool, mode:Mode, city:text, areaCode:text?}
UrgentIntake = Record + UrgentIntakeInput
PresenceInput {accepting:bool, modes:Mode[], areaCodes:text[]}
Presence = PresenceInput + {heartbeatAt:instant?, expiresAt:instant?}
ChoiceInput {lawyerId:uuid, serviceId:uuid, feeVersionId:uuid, termsVersion:text}
UrgentRequestInput = ChoiceInput + {intakeId:uuid}
AttemptInput {attemptId:uuid}
Attempt {id:uuid, lawyerId:uuid, status:AttemptState, expiresAt:instant, fee:Money}
UrgentRequest = Record + {state:UrgentState, mode:Mode, attempt:Attempt?, attendance:AttendanceState?, engagementId:uuid?, caseId:uuid?}
ProgressInput {stage:AttendanceState}
GrantInput {policyVersion:text, expiresAt:instant}
LocationGrant = Record + {expiresAt:instant, revokedAt:instant?}
LocationInput {grantId:uuid, latitude:number, longitude:number, accuracyMeters:number, observedAt:instant}
Session {joinUrl:text, expiresAt:instant}
Case = Record + {engagementId:uuid, status:CaseState, participantIds:uuid[], source:PLANNED|URGENT}
MessageInput {body:text}
Message {id:uuid, senderId:uuid, sequence:int, body:text, sentAt:instant}
ReadInput {sequence:int}
MilestoneInput {title:text, dueAt:instant?, state:OPEN|DONE}
Milestone = Record + MilestoneInput
Notice {id:uuid, kind:text, resourceId:uuid, createdAt:instant, readAt:instant?}
SubscriptionInput {resourceType:INBOX|CASE|URGENT_ATTEMPT, resourceId:uuid?}
Subscription {topic:text, expiresAt:instant}
PaymentInput {engagementId:uuid}
Payment = Record + {engagementId:uuid, fee:Money, status:PaymentState, checkoutUrl:text?}
ProviderEvent = provider-defined signed raw bytes, normalized internally to
  {eventRef:text, transactionRef:text, merchantRef:text, eventType:text, occurredAt:instant, amount:Money}
Refund = Record + {paymentId:uuid, amount:Money, status:RefundState}
Earning {id:uuid, engagementId:uuid, amount:Money, status:PENDING|SETTLED|REVERSED}
ReviewInput {caseId:uuid, rating:int[1..5], comment:text?}
Review = Record + ReviewInput + {status:SUBMITTED|PUBLISHED|HIDDEN}
TicketInput {subject:text, body:text, caseId:uuid?, replyEmail:text?}
TicketUpdate {status:TicketState?, assigneeId:uuid?, disposition:RESUME|COMPLETE|TERMINATE?, reason:text}
Ticket = Record + {status:TicketState, subject:text, caseId:uuid?, assigneeId:uuid?}
Account = Record + {displayName:text?, status:ACTIVE|RESTRICTED, roles:text[]}
RestrictionInput {scope:ACCOUNT|BOOKINGS, reason:text, endsAt:instant?}
RoleGrantInput {role:text, scope:text, reason:text}
Audit {id:uuid, actorId:uuid?, action:text, resourceId:uuid, occurredAt:instant, requestId:text}
ConfigInput {value:bool|int|text, reason:text}
Config = Record + {key:text, value:bool|int|text}
CatalogInput {aliases:text[], mappings:{category:UrgentCategory,jurisdictionCode:text}[], reason:text}
ContentInput {title:text, body:text, locale:text, publish:bool, reason:text}
Content = Record + {slug:text, title:text, body:text, locale:text, publishedAt:instant?}
Metrics {from:instant,to:instant, counts:{metric:text,value:int}[]}
```

See [workflows](workflows.md) for state enums and urgent category values. Minimum input rules include trimmed nonempty names and reasons, 80 characters for titles, 4,000 for narrative and message text, 16,000 for content body, ISO currency and locale allowlists, and controlled vocabularies for city, jurisdiction, mode, purpose, role and configuration keys. Dates and ranges must be ordered. Upload MIME, size and file scan rules depend on [integration configuration](integrations.md). Verify booking duration and mode against service and policy, verify location coordinates and timestamp for freshness, and reject unconfigured capabilities with a recoverable error. A changed source service version requires a refreshed quote and renewed consent before submission. Public projections exclude private evidence, phone, email, exact location, internal policy and private case data.
