# Acceptance and verification

Use behavior-first tests for implementation chunks. Cover state on both sides of each real action. Unit tests isolate policy. Integration tests run real transactions and constraints. Browser tests use independent authenticated contexts. Provider fakes verify contract and failure handling, then isolated provider tests verify actual capability. Retain commands, exit status, target environment and relevant assertion evidence in the chunk report.

| Scenario | Assertions |
|---|---|
| T01 Foundation | Liveness with or without DB, readiness 503 when inaccessible, actual migration upgrade on an isolated target, frontend build and API identity |
| T02 Routes | Cover every canonical route in the registry, keyboard navigation, loading/empty/retry states, deep links and unavailable actions, 390/1024/1440 viewports |
| T03 Identity | Real signup, confirmation, profile, sign-in/out and recovery; invalid/expired token, wrong user, unprivileged signup, role restriction, allowlisted returns, real RLS fixtures |
| T04 Verification | Applicant → submit → scoped reviewer claim → corrections or approval → eligibility. Claim and decision races, wrong reviewer, missing required evidence, identical and empty attachments, resubmission and private downloads |
| T05 Eligibility | Exactly 38 immutable canonical areas, aliases and searchable real rows, versioned pricing, eligibility filters, manual intake, no unverified results |
| T06 Planned booking | Client selects specific lawyer and slot, target accepts, case created once under no-prepayment pilot; reject stale fee and deep-link bypass; conflict, decline, reschedule, cancellation, unpaid gate |
| T07 Urgent booking | Fresh opt-in, eight category fixtures, explicit selection, committed private delivery, same-lawyer capacity and expiration race, no supply, retry with fresh choice, reconnect, consent denial and revocation |
| T08 Cases | One case per engagement; unauthorized unrelated user denied; ordered persisted messaging, reconnect, clean/rejected files, document ACL, completion and duplicate delivery |
| T09 Demo finance and disputes | Server-owned snapshots, simulated outcomes, replay and retry, exact commission, refund reversals, denied staff access, reviewed dispute resolution |
| T10 Release rehearsal | Full multi-user regression, tested migration path, backup/restore and failure recovery, redacted logs, operational alert rehearsal, accessibility and provider report |

Concurrency tests use synchronized independent database sessions and assert final row counts, states, timestamps and exclusivity after retries. Check append-only audit/event behavior. Test the cross-domain capacity race when urgent joins planned. Test pending payment gate with authoritative evidence simulation before provider integration, and repeat with sandbox in Chunk 9. Test RLS with actual browser-authenticated identities on a Supabase-compatible environment, with both expected allow and deny cases.

Use fixture data, authorized test accounts and isolated storage, auth and financial sandbox. Use a real test inbox for confirmation/recovery. Record provider tests as blocked when dependencies are missing and record which independent tests ran. Establish actual script names in Chunk 1. Every chunk report should include files, migrations and target, endpoints/routes, roles, commands/results, provider status, bugs, earlier-flow regressions and the approval gate.

## Final QA reproduction

1. Point `WAKEELNOW_BOOKING_TEST_DSN` at a fresh, empty loopback PostgreSQL database named `wakeelnow_booking_test`. Set `PYTHONPATH=services/api` and run `python -m pytest services/api/tests -q -rs`. This runs the full migrated schema and disposable workflows.
2. Set `WAKEELNOW_TEST_DEV_RLS=1` with the approved development connection configured to add hosted read-only catalog, revision, grant and identity checks. Professional approval tests now use disposable PostgreSQL.
3. Run `npm run lint -w wakeelnow-web`, `npm run typecheck -w wakeelnow-web`, `npm run build -w wakeelnow-web` and `npm run test:e2e -w wakeelnow-web`. Set `WAKEELNOW_BROWSER_CHANNEL=chrome` for installed Chrome. Set `WAKEELNOW_TEST_CATALOG_LIVE=1` to include the two read-only development catalog browser tests. The viewport checks cover login and directory layout and keyboard focus at 390, 1024 and 1440 pixels.
4. Run `alembic -c services/api/alembic.ini heads` and `alembic -c services/api/alembic.ini upgrade head --sql` to inspect the revision and offline SQL. Set `PYTHONIOENCODING=utf-8` when redirecting SQL on Windows so Urdu catalog rows are preserved. Use `npm audit --omit=dev`, `python -m pip check` and `pip-audit -r services/api/requirements.txt` for dependency checks.

The earlier seven backend skips were four opt-in hosted identity/catalog read checks and three verification tests tied to development. The approval and rejection cases now run on disposable PostgreSQL and the verification grants check remains hosted read-only. The earlier two browser skips were hosted catalog cases, enabled by the read-only opt-in.

## Deferred manual acceptance

- Genuine professional onboarding, real documents and admin approval.
- Confirmed client profile and terms, booking with a genuinely approved lawyer, and targeted Emergency request through acceptance or decline.
- Accepted engagement and case creation, signed-in messaging, notifications, and private case file upload and download.
- Consented GPS on separate physical devices and location revocation.
- Hosted voice and video with real microphones and cameras, including across separate networks.
- Hosted token expiry and refresh recovery.
- Signed-in demo checkout, refund, simulated ledger and earnings walkthrough.
- Final admin verification and operations walkthrough.
