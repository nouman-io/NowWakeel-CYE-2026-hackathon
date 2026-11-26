# Integration inventory

Credentials are supplied through environment configuration and secret storage. Browser configuration is deliberately public or restricted by provider origin. Production and test projects and credentials are isolated.

| Capability | Purpose | Required configuration | First phase and evidence |
|---|---|---|---|
| Supabase PostgreSQL | Durable data and transactions | Isolated DSN, intended DB role, verified TLS or CA, chosen direct/session/pool mode | 1, probe readiness and apply baseline to isolated DB |
| Supabase Auth | Identity, sessions and recovery | Project URL, publishable key, expected issuer/audience and key configuration, callback allowlist | 3, verify real signup, recovery and refresh |
| Email and SMS OTP | Contact verification and delivery | Test inbox, sender/SMTP config, approved senders and SMS credentials only if phone OTP is enabled | 3, real approved email flow, SMS optional |
| Supabase Storage | Private evidence and case documents | Private bucket names and policies, scoped server credentials, file limits and URL TTL | 4 evidence, 8 case files, prove ACL and rejected upload behavior |
| Malware scanning | Validate quarantined uploads | Configured scanner, service identity, size/type limits and retry policy | 4 and 8, keep unavailable uploads quarantined until scanning works |
| Supabase Realtime | Authorized private invalidations | Project/channel configuration, delivery identity and scoped topic grants | 7 urgent, 8 case and notification expansion, prove cross-session authorization |
| AI intake | Editable classification and brief draft | Server key, allowed provider/model, opt-in/minimal transmission, time and spend limits | 5 optional, manual flow remains available |
| Maps, geocoding and routing | Map display, coarse lookup, routes and estimated travel | Origin-restricted tile key or equivalent, geocoder/router endpoints, routing policy and consent | 7 optional providers, manual city/area and list recovery |
| Phone/video | Actual session with scoped room access | Provider account, server key, verified event handling and short-lived join tokens | 7 optional, show unavailable when unconfigured |
| Payments | Checkout, capture evidence, refunds and settlement | Sandbox merchant credentials, webhook verification secret, allowed currencies and capabilities | 9, verified sandbox events and reconciliation |
| External notifications | Optional email/SMS updates | Sender, provider key and traffic limits | 8, durable in-app inbox works independently |
| Hosting and operations | Deployment, recovery and telemetry | DNS, TLS, monitoring, backup and restore access, secret manager | 10 operational verification, explicit rollout authorization |

Emergency uses a receive-only private Broadcast topic, `wakeelnow:urgent:<auth.uid>`, per participant. FastAPI publishes `refresh` with the request UUID and persisted version. A server-side SSE bridge verifies the user session and subscribes with that user's JWT. The browser re-reads FastAPI after reconnect and on valid newer signals. Account suspension denies new joins and suppresses subsequent delivery from the publisher. Hosted public channels are enabled at the project level, and public channels with matching topic names did not receive the private signals. [Supabase Realtime Authorization](https://supabase.com/docs/guides/realtime/authorization)

Emergency maps use `NEXT_PUBLIC_MAPTILER_KEY` in the web environment and its approved HTTP origins. Set the separate backend-only `MAPTILER_GEOCODING_KEY` for server geocoding. With the server key absent, signed-in web users may query MapTiler from an origin allowed by the public key. Manual on-site addresses remain available. [MapTiler credentials](https://docs.maptiler.com/guides/developer/credentials/api-key/)

OSRM road routes use `OSRM_BASE_URL`, a configured HTTPS endpoint or a loopback development service. Road distance, estimated driving duration and geometry come from OSRM, after both participants consent to route processing. The public OSRM endpoint is for development smoke testing. Use a hosted or self-managed endpoint with appropriate privacy terms and service availability for deployment. Omit address and coordinate query strings from production access logs. [OSRM HTTP API](https://project-osrm.org/docs/v26.6.1/http.html)

The default public OSRM host is ignored outside `APP_ENVIRONMENT=development`. The final QA smoke test returned a 5.65 km road route with geometry from OSRM. The configured server MapTiler key returned Lahore results. MapTiler style requests returned HTTP 200 for localhost and HTTP 403 for an unlisted QA origin. Configure the actual demo or deployment origin before sharing a hosted URL.

Configure verified PostgreSQL TLS, Supabase Auth redirect origins, the private verification bucket and its server-only key, and a ClamAV executable with current signatures on the deployment host. WebRTC uses browser media and configured STUN. TURN is unconfigured, so cross-network connectivity remains unverified. Keep the database, Storage and TURN secrets on the server.

Emergency voice and video use WebRTC media. FastAPI rechecks the accepted engagement, both accounts and current lawyer eligibility for signaling. Private Realtime `call` broadcasts carry the request UUID and version only. Authenticated API reads deliver peer SDP and ICE from a short-lived queue. Media uses standard WebRTC DTLS-SRTP, with no application recording. Browser media permissions require HTTPS or localhost. [WebRTC peer connections](https://webrtc.org/getting-started/peer-connections)

Set `NEXT_PUBLIC_WEBRTC_STUN_URLS` in the web environment to a comma-separated list of development STUN URLs. STUN-only connectivity can fail on restrictive NAT, mobile and corporate networks. For a self-hosted Coturn relay, use a public host with DNS, enough relay bandwidth, reachable listener and relay ports, TLS certificates for `turns:`, and authenticated allocations with `use-auth-secret`. Configure `WEBRTC_TURN_URLS` and matching server-only `WEBRTC_TURN_SECRET` in the backend environment. Only time-limited credentials go to authorized browsers. No TURN host is provisioned in development. [Coturn configuration](https://github.com/coturn/coturn/blob/master/examples/etc/turnserver.conf)

AI output is untrusted editable data and cannot approve lawyers, select a lawyer for a client, or make legal determinations. Select payment provider after capability and merchant review. Use sandbox first. Escrow, custody and payouts require separate confirmed capability and policy.

Adapter results distinguish configured availability, pending, verified success, verified failure and unknown outcome as applicable. Persist intent before requesting external effects. Retain stable correlation identifiers, retry safely, redact payloads and rederive status from verified evidence. Track contract, fake-backed test and live sandbox evidence separately.
