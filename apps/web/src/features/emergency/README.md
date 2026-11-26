# Emergency legal assistance

The client chooses a GPS point, map pin, or service area and describes the urgent matter. A geographic search uses the selected 5 km or 10 km radius. Without a pin, matching uses the saved service area. Clients review the results and explicitly broadcast the request.

Lawyers opt in, choose supported categories and modes, and share fresh GPS or a deliberately chosen service pin. A lawyer's response is an offer of availability. The client selects one offer to open an active request. The same request appears in the lawyer's assigned queue and links both participants to the case workspace.

Matching runs in PostgreSQL using the selected radius, role and service eligibility, fresh presence, and capacity. Before selection, the client can see approximate advocate markers and the lawyer can see distance and service area. Exact on-site meeting details follow the existing participant consent rules.

GPS and matching do not require a map vendor key. See [provider configuration](../../../../../docs/integrations.md) for production map tiles, address search, road routing, and WebRTC relay.
