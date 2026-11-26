# Development sequence and acceptance gates

Each chunk lands the relevant database, backend, frontend/API wiring and automated tests together. Use the existing contracts and revise them when implementation evidence changes an approved decision. Foundation and route scaffolding have no business migrations or protected business logic beyond their stated scope. Stop at each approval gate.

| Chunk | Depends on | Implementation slice | Review evidence |
|---|---|---|---|
| 1 Foundation | Approved 0, isolated environment for DB checks | Repo and run scripts, Next.js homepage, FastAPI settings and health/readiness, Alembic baseline, Pytest/build/Playwright | T01, boot both processes, sanitized readiness and isolated migration proof |
| 2 Route infrastructure | 1 | Route groups, navigation and accessible states, typed transport and error handling, access metadata | T02 and build/typecheck, registry coverage by canonical path |
| 3 Real identity | 1–2 and Auth/email configuration | Identity, profiles, roles, consents and restrictions migrations, JWT checks, signup/recovery/dashboard | T03, verified contact and role boundaries in separate contexts |
| 4 Verification | 3, private Storage and scan configuration | Evidence and decision state, reviewer assignment and audit, lawyer/reviewer forms | T04, private evidence and audited real approval |
| 5 Discovery | 4 | Canonical catalog migration, eligibility, versioned fee and coverage, manual brief and search surfaces | T05, exactly 38 canonical rows and trusted service matching |
| 6 Planned | 5 | Planned slots, requests, reservations, quote snapshots, reschedules, authorized case handoff and client/lawyer pages | T06, no-prepayment pilot plus unpaid branch, race and access assertions |
| 7 Urgent | 5–6 and Realtime | Independent urgent intake, presence, attempt and attendance, minimal outbox and private invalidations, consent controls, client/lawyer pages | T07 and T06 regression, authorized canonical status recovery |
| 8 Shared case experience | 6–7, Storage/Realtime and scan configuration | Extend minimal cases with messages, documents, milestones and completion. Extend outbox to notification inbox and optional channels | T08, two-user persisted case journey and file ACL |
| 9 Finance and staff | 6–8, approved payment sandbox | Independent payment/refund/ledger, trusted case activation, earnings, reviews, support and staff screens | T09 plus paid activation regression and verified sandbox matrix |
| 10 Hardening | 1–9 | Fix verified defects, run regression, backup/restore, monitoring and operational readiness | T10 and limitations report for real deployment approval |

Chunk 6 implements planned capacity and an authorized handoff contract. Future chunks introduce shared case persistence and eligibility for each source under their own scope. Each migration addresses present tables and preserves prior rows.

Chunk 8 owns case persistence and workspace functionality. Chunk 9 adds verified payment capture to the handoff policy gate. Each booking domain keeps explicit lawyer choice.

Use [testing](testing.md) for assertions, [integrations](integrations.md) for configuration boundaries, and [status](status.md) for unresolved policy decisions and Chunk 1 prerequisites. Each chunk remains pending until its evidence is reviewed.
