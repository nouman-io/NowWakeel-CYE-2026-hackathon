# Permissions and trust boundaries

Every protected action requires a valid identity, current capability, matching resource scope and an allowed resource state. Use deny by default. Do not derive privileges from user-editable claims. Roles can coexist, and the server checks the capability for the requested action. Reviewer, support, finance, operations, audit, content, catalog, analytics and high-impact identity permissions are independently scoped.

Chunk 3 validates access-token claims against the configured issuer and authenticated audience, then uses Supabase Auth's user endpoint to verify the signed token and confirm email ownership. PostgreSQL supplies current application roles. App signup and recovery use Supabase's request limits and show a retry message on 429. The local app only grants the client role through completed, verified onboarding.

| Actor | Read | Mutate | Scope |
|---|---|---|---|
| Guest | Published catalog, profiles, safety and policy | Contact ticket with rate limit | Public projection only |
| Verified user | Own account, consent and inbox | Safe profile fields, preferences and own consent | Auth subject ID |
| Client | Own intake, requests, eligible search, case and payment | Submit, choose lawyer, decide reschedule, cancel, message/upload, request refund and review | Completed client profile and participant or payer |
| Lawyer applicant | Own profile, evidence and decision | Draft, upload, submit and correct | Own editable application |
| Approved lawyer | Own services, targeted inbox and assigned cases | Configure services, schedule and presence, decide targeted requests and serve assigned cases | Current approval plus resource-specific eligibility |
| Reviewer | Queue summary and assigned clean evidence | Claim and decide with reason | Assigned authority/jurisdiction scope; prohibit self-review |
| Support | Assigned tickets and explicitly granted case fields | Assign and resolve within permission, moderate reviews | Assignment plus time-limited case grant when needed |
| Booking operator | Redacted planned and urgent operations | Scoped escalation through owning service | Operational scope, no ordinary case/evidence/location access |
| Finance operator | Scoped payments, receipts, refunds and ledger | Authorized refund/reconciliation commands | Finance scope and limits, no case documents |
| Catalog/content staff | Relevant reference or policy revisions | Versioned mappings, aliases and published content | Specific capability |
| Analytics/auditor | Aggregate metrics or redacted audits | No modification | Individual read capability and scope |
| Account/settings admin | Scoped identities and allowlisted settings | Restrict accounts and version settings | Explicit admin capability, reason required |
| Super admin | Scoped privileged administration | Grant or revoke role with audit and stronger verification | Grant policy, no implicit confidential access |
| Provider service | Only matched integration resource | Verified, scoped state updates | Signed credential plus replay and payload checks |

## Auth and account controls

Validate bearer JWT against configured Supabase project keys, issuer, audience, expiry, allowed algorithms and subject. Cache trusted JWKS with bounded refresh. Resolve active restrictions and roles in the application database on every protected action. Missing/invalid identity yields 401, missing capability 403, and unauthorized object access 404. Verify contact before protected intake. Provision staff grants through authorized bootstrap and auditable administration. Require stronger staff session verification before sensitive operations. Use safe callback allowlists, provider abuse controls, TLS, strict origins and secure session handling. Session expiration returns the user to sign-in with only a validated local return path.

A BOOKINGS restriction prevents new listings and requests, revokes opt-in eligibility and invalidates pending lawyer acceptance. Existing active cases stay visible under case ACL with a scoped operator escalation for service continuity. An ACCOUNT restriction blocks protected business operations and routes the user to approved support/recovery. Case and refund remediation uses explicit staff permissions and audited resolution. Production suspension policy requires approval.

## Database, files, realtime and location

- Keep application tables private. Enforce row scopes in FastAPI and enforce RLS on any explicitly exposed relation, bucket or Realtime topic. Use distinct migration, runtime and delivery capabilities. Browser receives publishable configuration only.
- Use separate private buckets or isolated prefixes for evidence and case files. Server allocates opaque exact-object keys. Validate upload intent, size, byte signature, MIME, checksum and scan state. Download requires clean file and live parent ACL. Limit signing duration, revoke grants, invalidate provider access where possible and audit evidence issuance. Use a managed proxy if a signed link cannot meet revocation requirements.
- Only server-originated invalidations go to authenticated, authorized private topics. Resolve topic grants from current identity and membership or targeted attempt. Short expiry, topic revocation and reauthorization prevent stale subscribers from retrieving private data. Signals contain scoped IDs/version only. Scope later reads again.
- Coarse city/service area drives urgent discovery. Explicit grants allow precise location only between accepted active on-site participants. No third-party broadcast or staff default access. Recheck every write/read and stop on revocation, stale data, expiry or service termination. Keep raw location out of audit, notifications and observability.
- Verify raw payment webhook signature, event identity, merchant reference, amount and currency. Enforce uniqueness and monotonic provider evidence under locks. Store redacted digests and typed facts. Audit finance and role actions and require reason for privileged writes.

Audit records include actor, action, target, request ID, time, reason code and sanitized scope or outcome. Restrict audit readers, exclude credentials, full evidence, legal narrative, precise location and payment secrets. Track access to sensitive evidence. Establish export/deletion, legal holds, retention and backup expiry policy before public production.
