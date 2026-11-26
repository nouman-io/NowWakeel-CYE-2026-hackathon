# Phase 11 visual route map

The visual reference supplies layout, typography, colors and assets. WakeelNow routes and handlers determine what each control does.

| Figma reference | Existing routes | Adaptation |
|---|---|---|
| P01 Premium Homepage, `1:5508` | `/` and shared header and footer | White editorial hero, navy urgent band, directory cards, and call to action. Uses the original two illustrations and three SVGs. The service status still calls the existing health handler. Example metrics, suggested matches and testimonials are omitted. |
| P03 All 38 Legal Practice Areas, `1:4182` | `/practice-areas` | Uses the original taxonomy hero artwork. Search still queries the canonical catalog and the cards use its live results. |
| P04 Find a Lawyer, `1:3535` | `/lawyers` | Uses the search panel and result-card styling. The existing filters, query parameters, results and pagination drive the directory. The reference's sample lawyer records, photos and counts are excluded. |
| P02, P06, P08 and P10 | `/how-it-works`, `/urgent-help`, `/verification`, `/about` | Original editorial images and responsive hero layouts. Safety guidance and urgent entry continue to use the existing application. |
| P05, P07, P09, P11 and P12 | `/lawyers/[id]`, `/fees`, `/help`, `/contact`, `/legal/[slug]` | Profile dossier, compact information and centered help styles use the available application content. The sample profile portrait, help search, policy downloads and contact submissions are excluded because these routes have no matching data or handlers. |
| LV, N, E, J, F and portal frames | Existing auth, onboarding, client, lawyer, admin, Emergency, planned booking and case routes | Screen-specific styling remains pending. Each reference will adapt to the existing authorized route and state. |

The P01 file includes alternate homepages. This pass uses `1:5508`. P01 shows placeholder media areas in its practice-area cards, so the cards use the reference's plain color fields. Manrope and Inter are hosted locally, with their licenses beside the font files. Mobile and intermediate layouts reflow using CSS because this pass used the 1280 px reference frames.

## Protected route mapping for subsequent passes

| References | Existing destinations and states |
|---|---|
| LV01–LV02 | `/auth/signup/lawyer` and the existing verification screens. Use the existing email session and verification flow. |
| LV03–LV10 | `/lawyer/onboarding` and `/lawyer/verification`. The current application state determines which sections and controls appear on these routes. |
| N01–N08 | `/client/non-emergency/start`, `/client/non-emergency/intake`, `/client/non-emergency/lawyers` and `/client/non-emergency/lawyers/[id]`. The existing brief confirmation and search routes govern what can be shown. |
| N09–N15 | `/client/non-emergency/appointment`, `/client/non-emergency/review`, `/client/non-emergency/requests/[id]` and existing client demo checkout. Service, slot, response and payment states come from WakeelNow. |
| N16–N18 and F15 | Existing client and lawyer case routes, case messages and documents, and client feedback. Separate sources continue to link to the existing shared case workspace. |
| E, J and F Emergency frames | Existing `/client/emergency` entry, details, location, candidates, request and tracking routes. Availability, communication, expiry and recovery use the available controls for each real request state. |
| LO03–LO04 | `/lawyer/urgent` and `/lawyer/urgent/[id]`. The selected lawyer's inbox and accepted-request view supply the content. |

## Emergency portal pass

| Screenshot | Existing surface |
|---|---|
| F06, F12, F13 | The existing discovery screen shows eligible quotes or an empty state. Its search alternatives link to the existing intake editor. A map displays only the requesting client's saved on-site pin when one is available. |
| F07, F08 | The existing lawyer and service review route combines selected counsel, situation, service area, published fee and the current request consent action. |
| F09, F10, F14 | The existing request details render a centered pending view, accepted panels and an accessible confirmation dialog with the original cancellation action. |
| F11, F16 | The existing on-site tracking, manual location and connection status components supply the map and recovery controls. |
| F15 | The existing authorized case, messages and documents views use the Emergency treatment when the case originates from an urgent request. |
| LO03, LO04 | The existing lawyer inbox and request details use the same portal framing, with the current accept, decline, coordination and case actions. |

The references supply composition and palette. Live values supply the roster, deadlines, location, fee and status. Sample phone numbers, lawyer photos, statutory claims, escrow statements and unsupported search-radius controls are excluded.
