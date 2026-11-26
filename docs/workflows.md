# Workflows and state transitions

The authoritative state lives in PostgreSQL. Route state can be reconstructed from scoped API reads. A change uses a transaction and immutable event with actor or system identity and reason. See [REST contracts](api-contracts.md) for commands and [permissions](roles.md) for who may use them.

## 1. Client registration and login

~~~mermaid
flowchart TD
  A[Public entry] --> B[Signup or login]
  B --> C[Supabase Auth]
  C -->|Contact pending| D[Confirm email or configured OTP]
  D --> C
  C -->|Verified| E[Validate callback and bootstrap profile]
  E --> F{Client profile complete}
  F -->|No| G[Complete profile]
  G --> H[Dashboard]
  F -->|Yes| H
  C -->|Expired or failed| I[Retry or account recovery]
  I --> B
~~~

## 2. Client dashboard and navigation

~~~mermaid
flowchart TD
  A[Verified client dashboard] --> B[Planned assistance]
  A --> C[Urgent assistance]
  A --> D[Cases and messages]
  A --> E[Settings and consent]
  A --> F[Notifications and support]
  B --> G[Resume own planned request]
  C --> H[Resume own urgent request]
  G --> D
  H --> D
~~~

## 3. Lawyer onboarding and verification

~~~mermaid
flowchart TD
  A[Verified lawyer account] --> B[Profile and enrollment claims]
  B --> C[Private evidence upload]
  C --> D{Required evidence clean}
  D -->|No| C
  D -->|Yes| E[Submit application]
  E --> F[Reviewer queue]
  F -->|Changes requested| C
  F -->|Approved| G[Configure listing, services and availability]
  F -->|Rejected| H[Decision and support pathway]
~~~

## 4. Admin professional approval

~~~mermaid
flowchart TD
  A[Reviewer scoped queue] --> B[Claim eligible assignment]
  B --> C[Read scoped clean evidence]
  C --> D{Decision with reason}
  D --> E[Request corrections]
  D --> F[Reject]
  D --> G[Approve eligible claims]
  E --> H[Audit and notify]
  F --> H
  G --> H
~~~

## 5. Non-emergency discovery

~~~mermaid
flowchart TD
  A[Planned start] --> B{Intake method}
  B --> C[Manual 38-area catalog]
  B --> D[Optional AI draft]
  D -->|Unavailable| C
  C --> E[Confirm editable brief]
  D --> E
  E --> F[Filter eligible services]
  F -->|No results| G[Adjust filters or brief]
  G --> F
  F -->|Results| H[Client chooses lawyer and service]
  H --> I[Slot or allowed direct mode]
~~~

## 6. Planned booking and acceptance

~~~mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> REQUESTED: submit and hold slot
  REQUESTED --> DECLINED
  REQUESTED --> EXPIRED
  REQUESTED --> CANCELLED
  REQUESTED --> RESCHEDULE_PROPOSED
  RESCHEDULE_PROPOSED --> ACCEPTED: client accepts valid proposal
  RESCHEDULE_PROPOSED --> REQUESTED: reject or proposal expires, original hold live
  RESCHEDULE_PROPOSED --> EXPIRED: original request expires
  RESCHEDULE_PROPOSED --> CANCELLED
  REQUESTED --> ACCEPTED: selected lawyer accepts
  ACCEPTED --> CONFIRMED: same transaction
  CONFIRMED --> PAYMENT_REQUIRED: requires prepayment
  CONFIRMED --> ACTIVE: no prepayment
  CONFIRMED --> CANCELLED
  PAYMENT_REQUIRED --> ACTIVE: verified capture
  PAYMENT_REQUIRED --> CANCELLED: timeout or policy cancellation
  ACTIVE --> COMPLETED
  ACTIVE --> DISPUTED
  ACTIVE --> CANCELLED: policy permitted
  DISPUTED --> ACTIVE: resume
  DISPUTED --> COMPLETED: settlement
  DISPUTED --> CANCELLED: settlement
~~~

## 7. Emergency intake and discovery

~~~mermaid
flowchart TD
  A[Public urgent guidance] --> B[Authenticated urgent intake]
  B --> C[Select one of eight categories]
  C --> D{Immediate danger}
  D -->|Yes| E[Show official safety guidance]
  D -->|No| F[Select mode and area]
  E -->|Continue legal help| F
  F --> G[Filter verified accepting-now lawyers]
  G -->|None| H[Retry, change mode or widen area]
  H --> F
  G -->|Available| I[Client selects one lawyer]
  I --> J[Review fee and submit]
~~~

## 8. Urgent request and realtime acceptance

~~~mermaid
sequenceDiagram
  participant C as Client
  participant F as FastAPI
  participant D as PostgreSQL
  participant R as Private Realtime
  participant L as Selected lawyer
  C->>F: Submit explicit lawyer choice
  F->>D: Verify eligible, create pending attempt and outbox event
  D-->>F: Committed version
  F-->>C: Pending status
  F->>R: Deliver committed invalidation
  R-->>L: Private inbox update
  L->>F: Accept or decline target attempt
  F->>D: Lock request and lawyer, verify expiry and capacity
  D-->>F: Committed decision and event
  F-->>L: Authoritative result
  F->>R: Deliver status invalidation
  R-->>C: Refetch request
  C->>F: Get canonical status after signal or reconnect
~~~

## 9. Case management

~~~mermaid
stateDiagram-v2
  [*] --> ACTIVE: trusted engagement and payment gate
  ACTIVE --> COMPLETION_PENDING: participant requests completion
  COMPLETION_PENDING --> COMPLETED: other participant acknowledges
  ACTIVE --> DISPUTED
  COMPLETION_PENDING --> DISPUTED
  DISPUTED --> ACTIVE: resume
  DISPUTED --> COMPLETED: auditable resolution
  DISPUTED --> CLOSED: termination
  ACTIVE --> CLOSED: policy cancellation
  COMPLETED --> [*]
  CLOSED --> [*]
~~~

## 10. Messaging and documents

~~~mermaid
flowchart TD
  A[Authenticated case participant] --> B[Authorize membership]
  B --> C[Persist message and ordered event]
  C --> D[Scoped signal and canonical refetch]
  B --> E[Issue exact-object upload intent]
  E --> F[Upload then confirm metadata]
  F --> G[Quarantine and scan]
  G -->|Clean| H[Recheck ACL, issue short-lived download]
  G -->|Rejected| I[Report failure and allow new upload]
  H --> J[Revoke access or retain under policy]
~~~

## 11. Payments and refunds

~~~mermaid
flowchart TD
  A[Accepted engagement and trusted quote] --> B[Create stable payment intent]
  B --> C[Provider action and processing]
  C --> D{Signed evidence or reconciliation}
  D -->|Pending or unknown| C
  D -->|Failed| E[Allow policy-approved retry]
  D -->|Captured| F[Persist ledger and evaluate case activation]
  F --> G[Refund request]
  G --> H[Finance decision and balance check]
  H -->|Approved| I[Provider refund]
  H -->|Rejected| J[Record and notify]
  I --> K[Verified refund result and ledger]
~~~

## 12. Admin operations

~~~mermaid
flowchart TD
  A[Staff session] --> B[Resolve role, scope and target]
  B -->|Allowed| C[Read redacted queue or resource]
  B -->|Denied| D[Reject and record security event]
  C --> E{Requested action}
  E --> F[Verification decision]
  E --> G[Restriction or role grant]
  E --> H[Support, dispute or refund decision]
  E --> I[Catalog or policy revision]
  F --> J[Commit with reason and audit]
  G --> J
  H --> J
  I --> J
  J --> K[Outbox and scoped status]
~~~

## Transition rules and recovery

**Identity and verification.** After verified Auth, bootstrap the user profile exactly once. Individual client and lawyer profiles may coexist under separate unprivileged capabilities. VerificationState is DRAFT, SUBMITTED, UNDER_REVIEW, CHANGES_REQUESTED, APPROVED or REJECTED. Applicant submits a complete clean revision, reviewer claims and decides, and corrections create a new evidence revision before resubmission. Rejection is terminal for that application, with a policy-governed new application. Professional eligibility is separately PENDING, APPROVED, SUSPENDED or REVERIFICATION_REQUIRED. Approval does not enable listing or publisher eligibility by itself. Restrict new bookings immediately when verification or account eligibility is revoked.

**PlannedState.** The state identifiers are those in diagram 6. REQUESTED reserves the selected slot until decision or deadline. Target may propose a new time while the original is live. Hold a non-overlapping alternative until proposal decision or deadline. For overlapping alternatives, perform a single replacement arbitration at proposal acceptance and preserve the original on failure. Rejecting or expiring the proposal returns to REQUESTED if the original is live. Accepted proposals act as conditional lawyer acceptance, followed by the atomic confirmation policy. Direct request service needs a server-validated commitment window at acceptance, or remains unavailable. CONFIRMED and ACCEPTED remain observable as events even when the transaction proceeds immediately to ACTIVE or PAYMENT_REQUIRED. Cancellation applies the recorded policy, releases commitments, closes existing workspace actions as appropriate and may open a refund decision. Payment timeout cannot later activate a canceled engagement.

**UrgentCategory.** POLICE_ARREST (Police & Arrest), PROPERTY_EVICTION (Property & Eviction), FAMILY_SAFETY_PROTECTION (Family Safety & Protection), COURT_DEADLINES (Court & Deadlines), ACCIDENT_LIABILITY (Accident & Liability), BUSINESS_REGULATORY (Business & Regulatory), CYBERCRIME_DIGITAL_THREATS (Cybercrime & Digital Threats), OTHER_URGENT (Other Urgent Matters). Category mapping is independent of the 38-area catalog.

**UrgentState.** DRAFT → SEARCHING → LAWYER_SELECTED → PENDING_ACCEPTANCE. The first three may exist only in intake/navigation until submit creates the parent and first pending attempt. PENDING_ACCEPTANCE → ACCEPTED, DECLINED, EXPIRED or CANCELLED. DECLINED/EXPIRED → SEARCHING, then only materialize a fresh attempt after a new explicit client choice. ACCEPTED → CONFIRMED → ACTIVE or PAYMENT_REQUIRED under the same shared engagement policy. PAYMENT_REQUIRED → ACTIVE on verified capture or CANCELLED on expiration/cancellation. ACTIVE → COMPLETED, DISPUTED or policy-permitted CANCELLED. DISPUTED → ACTIVE, COMPLETED or CANCELLED through authorized resolution. Accepted/confirmed milestones may commit with the next state as events. AttemptState is PENDING, ACCEPTED, DECLINED, EXPIRED or CANCELLED. Only the selected target can accept or decline a PENDING attempt. Acceptance is immutable once recorded even if the engagement is later canceled. Heartbeat freshness, capacity, role and eligibility are rechecked under the same lawyer lock as planned commitments. Expiry uses DB time and wins once the deadline passes. Realtime sends invalidations after commit. Poll canonical status with backoff if disconnected and use the last known status and its age until refreshed.

**AttendanceState.** PREPARING → EN_ROUTE → ARRIVED → IN_SESSION. Confirmed and active on-site service is required. Only the accepted lawyer records progress. Grant precise location per consenting party and specific counterparty. Revocation, timeout, cancellation or completion disables sharing. Stale GPS is visibly unavailable. A physical danger response shows public official guidance. Verify local guidance before publishing.

**Engagement and case.** Engagement lifecycle records CONFIRMED, PAYMENT_REQUIRED, ACTIVE, COMPLETED, CANCELLED or DISPUTED. Only an ACTIVE engagement creates its case and membership. CaseState identifiers are those in diagram 9. Completion requests keep requester and timestamp, and require acknowledgment from the other party or recorded scoped dispute resolution. The source request becomes COMPLETED when the case completes. Closed cases preserve permitted read access according to retention and service policy. TicketState is OPEN, ASSIGNED, RESOLVED or CLOSED, with audit on assignment and resolution.

**Messages and files.** Send uses a stable retry key. Persist sender and allocate the next sequence under the case lock. Read cursors move forward only. DocumentState is AWAITING_UPLOAD → QUARANTINED → CLEAN or REJECTED, with EXPIRED for unused upload intents and REMOVED for policy removal. Quarantine remains inaccessible until scan succeeds. Failed scan retries stay quarantined, and rejected files require a new upload. Reauthorize on each signed URL issue. Signed links have a bounded validity window, so choose a proxy where instant revocation is required.

**PaymentState.** CREATED → REQUIRES_ACTION or PROCESSING; either pending state → CAPTURED or FAILED on authoritative evidence. Failed attempts may be recreated under policy after reconciliation. CAPTURED may project REFUND_PENDING, REFUNDED (fully refunded) or REFUND_FAILED. Partial refunds remain captured with refund records and ledger amounts. RefundState allows REQUESTED → APPROVED or REJECTED, APPROVED → PROCESSING, and PROCESSING → REFUNDED or FAILED. REJECTED is terminal. Retries use the same provider reference until the prior outcome is known. Late capture after cancellation reconciles into finance/refund review and cannot create a case. Duplicate or older webhooks do not undo a terminal financial fact. Timeout and unknown outcomes remain pending reconciliation.

**Timers and retries.** Version conflicts refresh then let the user decide again. Rollback leaves no committed success event. Expiry jobs use idempotent transitions and check the same predicates as foreground calls. Provider/outbox retries are bounded and observable, with operator reconciliation after retry exhaustion. Never submit another lawyer attempt implicitly. Production deadlines, case access after suspension and cancellation/refund rules require the approvals in [status](status.md).
