# Navigation and API performance

The baseline was commit 04d0532. Both local production builds ran with Node 24.22.3 and Next.js 16.4.6. Headless Chrome ran with 75 ms of emulated latency and 10/5 Mbps download/upload limits. Each production data point below includes 15 warm runs. The development sample includes five warm runs. A DOM observer captured when the destination heading appeared.

| Public home → sign-in | Baseline production p50 / p95 | Updated production p50 / p95 | Updated development p50 / p95 |
| --- | --- | --- | --- |
| Click → next animation frame | 9 / 11 ms | 9 / 10 ms | 10 / 10 ms |
| Click → first matching request | 2 / 5 ms | 2 / 3 ms | 6 / 24 ms |
| Matching request TTFB | 102 / 107 ms | 103 / 108 ms | 130 / 151 ms |
| Click → destination heading | 332 / 368 ms | 328 / 332 ms | 250 / 326 ms |

The next frame is a paint opportunity. It does not prove that every control painted feedback within that period. Warm runs registered one login request per click and no main-thread long tasks in this sample. The first production heading timings were 345 ms and 347 ms. These numbers show broadly stable public latency. They do not establish a signed-in speedup.

On the deployed site, three anonymous requests to each of client emergency, lawyer verification and admin verification returned HTTP 303 with TTFB between 0.86 and 1.19 seconds. In a separate throttled four-click browser sample, public home-to-login took 0.84–1.38 seconds to reach the heading. The browser initiated requests in approximately 2–9 ms. One run emitted two matching login requests. The results do not isolate hosting cold starts. No changes were deployed.

| Protected operation | Before | After | Remaining measurement |
| --- | --- | --- | --- |
| Portal initial render | The root could render an unused public header with an additional identity request | Public header scoped to public routes and duplicate session reads within a React render can share request-local results | Authenticated portal TTFB and route timing |
| Existing account identity | Bootstrap INSERT plus identity read | Identity read, with bootstrap only for a missing account | PostgreSQL duration and query plans |
| Lawyer verification status | Application lookup, profile, credentials, documents and history | Application lookup and history, 5 → 2 application queries | Live Supabase and PostgreSQL timings |
| Admin finance | 10 queries per view | Payments 5, restrictions 2, disputes/reviews/audit 1 each | Authenticated API percentiles |

Query counts exclude shared authentication work. The existing default API responses remain available. FastAPI still calls Supabase to verify authenticated sessions and checks current roles and restrictions. Response timing and safe route-template logs now capture total API and auth durations. Offline ASGI measurements across 20 calls each were 2.06 / 4.13 ms p50/p95 for health and 3.06 / 5.88 ms for anonymous verification HTTP 401. Those measurements exclude network, Supabase, and PostgreSQL.

The portal shell stays visible while route-level skeletons load. Workspace links use Next.js pending state and default partial prefetch. Full protected-data prefetch was left out pending an authenticated waterfall. Read-only verification requests have a bounded wait. Existing upload and mutation budgets were preserved.

## Emergency and authentication follow-up

| Operation | Before p50 / p95 | After p50 / p95 | Measurement scope |
| --- | ---: | ---: | --- |
| Urgent request detail database stage | 1.211 / 1.834 ms | 0.765 / 1.375 ms | 100 warm fixture runs on an isolated PostgreSQL engine. Reads fell from four to one. Excludes network and authorization. |
| Versioned MapLibre worker TTFB | 4.77 / 8.95 ms | 3.34 / 4.97 ms | 30 warm loopback requests per production build. Both returned 550,754 bytes. Excludes browser map initialization and remote tiles. |
| Four simultaneous same-session verifications | 42.30 / 43.12 ms | 21.43 / 21.91 ms | 30 sampled batches with a synthetic 20 ms upstream and a two-request concurrency limit. Total upstream requests fell from 140 to 35 across 35 batches. Live Supabase latency was not measured. |

The emergency detail query preserves history order and applies the existing meeting-visibility decision before serializing data. Broadcast startup reuses its authoritative match snapshot for notifications and the response, avoiding a second matching query. The dispatch countdown updates independently of the map and offers list. The map worker caches only the installed public asset. The public practice-area taxonomy can revalidate every 60 seconds and fetches in parallel with Lawyer Services data. Auth results are shared only with identical tokens that overlap the same in-flight Supabase call, within one backend process. A later request still contacts Supabase. Each request still checks its own database identity, role, restrictions, and verification state.

TypeScript, ESLint, production builds, five production Playwright cases, four earlier development Playwright cases, and 16 isolated backend regression cases passed. Browser traces cover public navigation, anonymous protection of each portal, and the public map worker. No shared accounts or data were used. Authenticated role switching, signed-in verification latency, React commit profiles, production database plans, and the complete two-party Emergency flow remain unmeasured. Signed-in map initialization, remote tile latency, submission, acceptance, GPS and WebRTC need an approved isolated environment.

## Authenticated rendering follow-up

- The Client Emergency entry now consumes the city and district already returned by the protected route guard. The guard replaces any incoming defaults header, and the header is passed internally to the server render. It carries no authentication decision and authorizes no API request.
- Client, Lawyer and Admin sidebar links prefetch on hover or keyboard focus. Scrolling a menu item into view no longer starts an authenticated prefetch for that item.
- Client dispatch refreshes its live data without re-rendering the page through Next.js. Reconnect requests a fresh snapshot. If a live event arrives during a fetch, a follow-up fetch reconciles the update. The active request redirect, foreground polling fallback and backend availability rules remain in place.
- Lawyer Overview uses the smaller verification response and streams assigned requests separately after the existing approval gate. The dashboard controls can render before the request lists return.

| Client Emergency entry | Before p50 / p95 | After p50 / p95 |
| --- | ---: | ---: |
| Direct protected document TTFB | 283 / 339 ms | 280 / 307 ms |
| Direct protected document received in full | 541 / 605 ms | 543 / 569 ms |
| Client Settings sidebar click → Emergency heading | 643 / 655 ms | 605 / 605 ms |

These are local production-build comparisons using the real Next.js proxy and browser navigation, a synthetic session, and an isolated identity service with a fixed 250 ms response delay. Chrome ran with 60 ms of simulated latency. Direct documents used loopback HTTP without browser prefetch. There were 12 warm document requests and eight warm sidebar clicks per build. The direct request emitted three identity lookups before and two after. The sidebar click interval still emitted two in both builds. A caller-supplied location hint was ignored in favor of the verified fixture location and was absent from the public response. These small samples do not establish hosted percentiles.

The route guard still performs a live identity check. Hosting instance startup, real database pool checkout, hosted Supabase round trips, remote map assets and two-party Emergency timing still require an approved isolated environment with representative deployment settings. No hosting or database configuration was changed.

## Emergency inbox and selected-lawyer review

The Lawyer Emergency route preserves the driver console added upstream. Its heading streams while the console loads radar and assigned requests in parallel. Client review of a selected advocate now makes one protected request for the owned intake and current quote. The new endpoint uses the existing client guard, intake ownership/lock and matching rules. Existing endpoints and submission checks are preserved.

| Local production rendering | Before p50 / p95 | After p50 / p95 |
| --- | ---: | ---: |
| Lawyer Emergency inbox heading received | 884 / 889 ms | 274 / 307 ms |
| Lawyer Emergency inbox full HTML received | 885 / 890 ms | 881 / 902 ms |
| Selected-lawyer review full HTML received | 601 / 606 ms | 600 / 614 ms |

Each comparison used 12 warm protected HTTP requests per build, real Next.js server rendering, and local role and upstream data fixtures with fixed delays. The headline metric is the first HTML containing the heading, not a browser paint or an interactive-control timing. The Lawyer inbox figures were collected before integrating the upstream driver console, so they do not quantify the final console's latency. Selected-lawyer review reduced its data calls from two to one. The baseline fetched them in parallel, so the fixture showed essentially unchanged median response time.

The final production build, TypeScript, ESLint, six Playwright cases and all 19 available backend regression tests passed. The new selected-lawyer endpoint returned HTTP 401 to an anonymous request. Hosted signed-in timings, production database behavior, and the full two-party Emergency flow remain unverified. No shared accounts were used and no changes were deployed.
