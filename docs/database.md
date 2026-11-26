# PostgreSQL data contract

Chunk 7 revision `0006_urgent` adds ten private tables covering categories, mappings, intakes, preferences, presence, requests, attempts, history, progress and revocable meeting consent. It seeds only categories and mappings. On Supabase, the migration adds a receive-only policy on `realtime.messages` matching the verified actor's urgent topic. Meeting fields remain in private tables. Urgent and planned writes serialize on the existing lawyer identity lock for overlapping commitments.

Revision `0008_verification_size` sets the inclusive `wakeelnow.verification_documents.byte_count` range to 1 through 20,971,520 bytes. The downgrade restores the previous 10 MiB limit and fails if a larger document is recorded.

Chunk 6 revision `0005_planned_booking` adds `planned_requests`, `planned_reservations`, `planned_status_history`, `planned_reschedules`, `planned_cancellations` and `planned_idempotency`. All six use private RLS and have no browser grants. Booking rows snapshot the confirmed brief, service, duration and fee version. Capacity writes and availability edits serialize on the lawyer identity row. Scoped route reads and mutations reconcile expired holds, and availability excludes expired holds immediately.

Chunk 1 includes Alembic revision `0001_baseline`. Its initial upgrade creates an empty `wakeelnow` application schema and `public.wakeelnow_alembic_version` with restricted access. Application entities below are introduced in their assigned chunks. See the [README](../README.md) for SQL review and target verification commands.

Chunk 3 adds `0002_identity` with `user_profiles`, `client_profiles`, `user_roles`, `user_consents` and `account_restrictions`. The tables reference `auth.users` and enable RLS with no browser grants. The runtime enforces ownership using the verified Auth subject. Public onboarding inserts only its own client grant and cannot recreate a revoked grant. Additional consent purposes and privilege scopes will be introduced with the relevant domains.

Chunk 4 adds `0003_verification` with RLS-protected `lawyer_profiles`, `verification_applications`, `professional_credentials`, `verification_documents`, `verification_decisions` and `verification_audit`. It extends role grant provenance for named operator bootstrap and leaves the revocation constraint intact. The application and claim are locked during transitions. Review decisions are tied to application versions. Replaced evidence is retained privately and becomes inaccessible through the application. The broader catalog and file-domain tables below describe later implementation slices.

Chunk 5 adds `0004_catalog` with `practice_areas`, `service_offerings`, `service_fee_versions`, `planned_availability` and `legal_intakes`, all without browser grants. It seeds 38 fixed catalog identifiers and multilingual search aliases. Offering price and scope revisions are append-only through the API. Dated availability changes serialize per lawyer. Booking reservations and recurring schedules are not represented in this dated-window slice.

Application tables live in a private schema. Alembic owns the sole application revision chain for schema, reference seeds, grants and application RLS policies. Supabase owns the Auth and Storage schemas. Use supported provider interfaces for buckets and provider-managed configuration. Keep the migration owner separate from the application role.

Every table has UUID primary key `id` unless otherwise noted. The `user_profiles.id` FK references `auth.users.id`, represented as `auth_users` in the diagram. Other FKs reference the named table primary key, with a question mark indicating nullable. Add indexes to FK columns unless covered by a leading composite index. Require named checks and constraints. Mutable records have created and updated timestamps and an integer version when exposed for conditional updates. Event timestamps are server-generated as timestamptz. Money is nonnegative bigint minor units within the API safe integer range and has explicit ISO currency. Ledger rows use direction independently. Conventional field types are enums for state/mode, int for count or sequence, bool for flags, text for names and codes, JSONB for bounded metadata, and typed arrays for multi-value modes or languages. Use FK-backed reference codes where a stable code is exposed to clients. Preserve source records by default with restrictive FK deletion.

## ERD

The diagram enumerates FK edges. Unique constraints, optional one-to-one associations and scope rules are specified in the tables.

~~~mermaid
erDiagram
  auth_users ||--o| user_profiles : id
  user_profiles ||--o{ user_roles : user_id
  user_profiles ||--o{ user_roles : granted_by
  user_profiles ||--o{ client_profiles : user_id
  user_profiles ||--o{ user_consents : user_id
  user_profiles ||--o{ account_restrictions : user_id
  user_profiles ||--o{ account_restrictions : actor_id
  user_profiles |o--o{ audit_events : actor_id
  user_profiles ||--o{ platform_settings : changed_by
  user_profiles ||--o{ content_versions : editor_id
  user_profiles ||--o{ lawyer_profiles : user_id
  lawyer_profiles ||--o{ verification_applications : lawyer_id
  verification_applications ||--o{ credential_claims : application_id
  practice_areas ||--o{ credential_claims : area_id
  verification_applications ||--o{ reviewer_assignments : application_id
  user_profiles ||--o{ reviewer_assignments : reviewer_id
  verification_applications ||--o{ verification_decisions : application_id
  user_profiles ||--o{ verification_decisions : reviewer_id
  verification_applications ||--o{ verification_documents : application_id
  documents ||--o{ verification_documents : document_id
  practice_areas ||--o{ practice_area_aliases : area_id
  service_areas |o--o{ service_areas : parent_id
  lawyer_profiles ||--o{ lawyer_practice_areas : lawyer_id
  practice_areas ||--o{ lawyer_practice_areas : area_id
  credential_claims ||--o{ lawyer_practice_areas : claim_id
  lawyer_profiles ||--o{ service_offerings : lawyer_id
  practice_areas ||--o{ service_offerings : area_id
  service_offerings ||--o{ service_coverage : service_id
  service_areas ||--o{ service_coverage : area_id
  service_offerings ||--o{ service_fee_versions : service_id
  practice_areas ||--o{ urgent_category_mappings : area_id
  client_profiles ||--o{ legal_intakes : client_id
  practice_areas |o--o{ legal_intakes : area_id
  legal_intakes ||--o{ intake_answers : intake_id
  legal_intakes ||--o{ case_briefs : intake_id
  practice_areas ||--o{ case_briefs : area_id
  client_profiles ||--o{ search_events : client_id
  legal_intakes |o--o{ search_events : planned_intake_id
  emergency_intakes |o--o{ search_events : urgent_intake_id
  search_events ||--o{ match_decisions : search_event_id
  lawyer_profiles ||--o{ match_decisions : lawyer_id
  lawyer_profiles ||--o{ regular_schedules : lawyer_id
  lawyer_profiles ||--o{ schedule_exceptions : lawyer_id
  lawyer_profiles ||--o{ appointment_slots : lawyer_id
  service_offerings ||--o{ appointment_slots : service_id
  client_profiles ||--o{ planned_booking_requests : client_id
  lawyer_profiles ||--o{ planned_booking_requests : lawyer_id
  case_briefs ||--o{ planned_booking_requests : brief_id
  service_offerings ||--o{ planned_booking_requests : service_id
  service_fee_versions ||--o{ planned_booking_requests : fee_version_id
  appointment_slots |o--o{ planned_booking_requests : slot_id
  booking_quotes |o--o{ planned_booking_requests : quote_id
  planned_booking_requests ||--o{ planned_reservations : request_id
  appointment_slots ||--o{ planned_reservations : slot_id
  capacity_holds ||--o{ planned_reservations : commitment_id
  planned_booking_requests ||--o{ reschedule_proposals : request_id
  planned_reservations |o--o{ reschedule_proposals : reservation_id
  appointment_slots ||--o{ reschedule_proposals : slot_id
  planned_booking_requests ||--o{ planned_booking_events : request_id
  user_profiles |o--o{ planned_booking_events : actor_id
  planned_booking_requests ||--o{ planned_cancellations : request_id
  user_profiles ||--o{ planned_cancellations : actor_id
  lawyer_profiles ||--o{ capacity_holds : lawyer_id
  planned_booking_requests |o--o{ capacity_holds : planned_request_id
  emergency_request_attempts |o--o{ capacity_holds : urgent_attempt_id
  client_profiles ||--o{ emergency_intakes : client_id
  service_areas |o--o{ emergency_intakes : area_id
  lawyer_profiles ||--o{ urgent_opt_ins : lawyer_id
  lawyer_profiles ||--o{ urgent_presence : lawyer_id
  emergency_intakes ||--o{ emergency_requests : intake_id
  client_profiles ||--o{ emergency_requests : client_id
  emergency_requests ||--o{ emergency_request_attempts : request_id
  lawyer_profiles ||--o{ emergency_request_attempts : lawyer_id
  service_offerings ||--o{ emergency_request_attempts : service_id
  booking_quotes ||--o{ emergency_request_attempts : quote_id
  emergency_requests ||--o{ emergency_status_events : request_id
  emergency_request_attempts |o--o{ emergency_status_events : attempt_id
  user_profiles |o--o{ emergency_status_events : actor_id
  emergency_request_attempts ||--o{ attendance_events : attempt_id
  user_profiles ||--o{ attendance_events : actor_id
  emergency_request_attempts ||--o{ location_grants : attempt_id
  user_profiles ||--o{ location_grants : owner_id
  user_profiles ||--o{ location_grants : recipient_id
  user_consents ||--o{ location_grants : consent_id
  location_grants ||--o{ location_updates : grant_id
  emergency_request_attempts ||--o{ communication_sessions : attempt_id
  service_offerings ||--o{ booking_quotes : service_id
  service_fee_versions ||--o{ booking_quotes : fee_version_id
  planned_booking_requests |o--o{ engagements : planned_request_id
  emergency_request_attempts |o--o{ engagements : urgent_attempt_id
  booking_quotes ||--o{ engagements : quote_id
  client_profiles ||--o{ engagements : client_id
  lawyer_profiles ||--o{ engagements : lawyer_id
  engagements ||--o| cases : engagement_id
  user_profiles |o--o{ cases : completion_requested_by
  cases ||--o{ case_participants : case_id
  user_profiles ||--o{ case_participants : user_id
  cases ||--o{ case_access_grants : case_id
  user_profiles ||--o{ case_access_grants : user_id
  support_tickets ||--o{ case_access_grants : ticket_id
  cases ||--o{ case_milestones : case_id
  cases ||--o{ appointments : case_id
  planned_booking_requests |o--o{ appointments : planned_request_id
  cases ||--o{ case_deliverables : case_id
  case_milestones |o--o{ case_deliverables : milestone_id
  documents |o--o{ case_deliverables : document_id
  cases ||--o{ messages : case_id
  user_profiles ||--o{ messages : sender_id
  cases ||--o{ message_reads : case_id
  user_profiles ||--o{ message_reads : user_id
  user_profiles ||--o{ documents : owner_id
  cases |o--o{ documents : case_id
  verification_applications |o--o{ documents : application_id
  documents ||--o{ document_permissions : document_id
  user_profiles ||--o{ document_permissions : grantee_id
  engagements ||--o{ payment_intents : engagement_id
  user_profiles ||--o{ payment_intents : payer_id
  payment_intents |o--o{ payment_events : payment_id
  payment_intents ||--o{ refund_requests : payment_id
  user_profiles ||--o{ refund_requests : requested_by
  user_profiles |o--o{ refund_requests : decided_by
  payment_intents ||--o{ financial_ledger_entries : payment_id
  payment_events ||--o{ financial_ledger_entries : event_id
  refund_requests |o--o{ financial_ledger_entries : refund_id
  lawyer_profiles ||--o{ financial_ledger_entries : lawyer_id
  payment_intents ||--o{ invoices : payment_id
  lawyer_profiles ||--o{ payout_records : lawyer_id
  payout_records ||--o{ payout_allocations : payout_id
  financial_ledger_entries ||--o{ payout_allocations : ledger_entry_id
  cases ||--o{ reviews : case_id
  client_profiles ||--o{ reviews : client_id
  user_profiles |o--o{ support_tickets : reporter_id
  cases |o--o{ support_tickets : case_id
  user_profiles |o--o{ support_tickets : assignee_id
  support_tickets ||--o{ disputes : ticket_id
  cases ||--o{ disputes : case_id
  user_profiles ||--o{ disputes : opened_by
  user_profiles ||--o{ notifications : recipient_id
  outbox_events ||--o{ notifications : outbox_id
  notifications ||--o{ notification_delivery_attempts : notification_id
  user_profiles ||--o{ realtime_topic_grants : user_id
~~~

## Identity

| Table | Foreign keys | Domain columns | Constraints and indexes | Ownership |
|---|---|---|---|---|
| user_profiles | id:auth_users | display_name,language,contact_preferences,status | PK is Auth UUID | self |
| user_roles | user_id:user_profiles,granted_by:user_profiles? | role,scope,effective_at,revoked_at | unique active user/role/scope | identity |
| client_profiles | user_id:user_profiles | city_code,onboarding_state | unique user | self |
| user_consents | user_id:user_profiles | purpose,policy_version,granted,version,created_at,updated_at | unique user/purpose/policy version | self and enforcement |
| account_restrictions | user_id:user_profiles,actor_id:user_profiles | scope,reason,starts_at,ends_at,revoked_at | index user/scope/time | identity staff |
| audit_events | actor_id:user_profiles? | action,resource_type,resource_id,request_id,occurred_at,metadata | index resource/time and actor/time; append only | auditor |
| request_idempotency | - | actor_scope,operation,target_scope,key,request_hash,state,result_ref,expires_at | unique actor/operation/target/key; expiry index | service |
| platform_settings | changed_by:user_profiles | key,value,policy_version | unique key | configuration staff |
| content_versions | editor_id:user_profiles | slug,locale,revision,title,body,published_at,retired_at | unique slug/locale/revision; one current published revision | public projection or editor |

## Catalog

| Table | Foreign keys | Domain columns | Constraints and indexes | Ownership |
|---|---|---|---|---|
| lawyer_profiles | user_id:user_profiles | slug,display_name,bio,languages,listing_enabled,eligibility_status | unique user and slug; index eligibility/listing | self and public projection |
| verification_applications | lawyer_id:lawyer_profiles | state,revision,submitted_at | unique lawyer/revision; one open application | applicant and scoped reviewer |
| credential_claims | application_id:verification_applications,area_id:practice_areas | authority,enrollment_ref,jurisdiction_code,representation_scope | unique application/authority/enrollment/jurisdiction/area/scope | applicant and assigned reviewer |
| reviewer_assignments | application_id:verification_applications,reviewer_id:user_profiles | assigned_at,released_at | one active assignment per application | assigned reviewer and lead |
| verification_decisions | application_id:verification_applications,reviewer_id:user_profiles | decision,reason,application_revision | unique application/revision; append only | scoped reviewer and applicant projection |
| verification_documents | application_id:verification_applications,document_id:documents | attached_at | unique document; matching document parent | applicant and assigned reviewer |
| practice_areas | - | slug,name,catalog_version | unique immutable slug and canonical ID | public |
| practice_area_aliases | area_id:practice_areas | locale,normalized_text | unique area/locale/text; index normalized text | public and catalog staff |
| service_areas | parent_id:service_areas? | code,label,kind | unique code | reference read |
| lawyer_practice_areas | lawyer_id:lawyer_profiles,area_id:practice_areas,claim_id:credential_claims | verified_at | unique lawyer/area/claim; index area/lawyer | verified projection |
| service_offerings | lawyer_id:lawyer_profiles,area_id:practice_areas | name,modes,duration_minutes,published,direct_request_allowed | positive duration; index area/published | owner and eligible public projection |
| service_coverage | service_id:service_offerings,area_id:service_areas | - | unique service/area and index area/service | owner and eligible projection |
| service_fee_versions | service_id:service_offerings | revision,scope,amount_minor,currency,effective_at | unique service/revision and id/service_id; immutable | owner and eligible projection |
| urgent_category_mappings | area_id:practice_areas | category,jurisdiction_code,policy_version,effective_at | unique category/area/jurisdiction/policy version | catalog staff |

## Planned

| Table | Foreign keys | Domain columns | Constraints and indexes | Ownership |
|---|---|---|---|---|
| legal_intakes | client_id:client_profiles,area_id:practice_areas? | narrative,state | index client/update time | owner |
| intake_answers | intake_id:legal_intakes | question_key,answer | unique intake/question | owner |
| case_briefs | intake_id:legal_intakes,area_id:practice_areas | revision,summary,confirmed_at | unique intake/revision; immutable confirmed revision | owner and targeted snapshot |
| search_events | client_id:client_profiles,planned_intake_id:legal_intakes?,urgent_intake_id:emergency_intakes? | result_count,filter_codes | exclusive source; index client/time; omit private detail | restricted telemetry |
| match_decisions | search_event_id:search_events,lawyer_id:lawyer_profiles | reason_codes,eligible | unique search/lawyer | eligibility diagnostics |
| regular_schedules | lawyer_id:lawyer_profiles | weekday,local_start,local_end,timezone,mode | unique lawyer/day/range/mode | owner |
| schedule_exceptions | lawyer_id:lawyer_profiles | starts_at,ends_at,mode,available | index lawyer/start | owner |
| appointment_slots | lawyer_id:lawyer_profiles,service_id:service_offerings | starts_at,ends_at,mode,withdrawn_at | unique service/start/end/mode; index lawyer/start | scoped slot projection |
| planned_booking_requests | client_id:client_profiles,lawyer_id:lawyer_profiles,brief_id:case_briefs,service_id:service_offerings,fee_version_id:service_fee_versions,slot_id:appointment_slots?,quote_id:booking_quotes? | state,mode,expires_at | unique non-null quote; index client/state and lawyer/state/expiry | client and target after submission |
| planned_reservations | request_id:planned_booking_requests,slot_id:appointment_slots,commitment_id:capacity_holds | purpose,state,expires_at | unique commitment; one active reservation per request/purpose | planned service |
| reschedule_proposals | request_id:planned_booking_requests,reservation_id:planned_reservations?,slot_id:appointment_slots | state,expires_at | one open proposal per request | target proposes and client decides |
| planned_booking_events | request_id:planned_booking_requests,actor_id:user_profiles? | from_state,to_state,reason_code,sequence | unique request/sequence; append only | booking parties |
| planned_cancellations | request_id:planned_booking_requests,actor_id:user_profiles | reason,policy_version | unique request | booking parties and scoped staff |
| capacity_holds | lawyer_id:lawyer_profiles,planned_request_id:planned_booking_requests?,urgent_attempt_id:emergency_request_attempts? | starts_at,ends_at,state,expires_at | exclusive source; no overlapping held or committed range per lawyer; expiry index | shared capacity service |

## Urgent

| Table | Foreign keys | Domain columns | Constraints and indexes | Ownership |
|---|---|---|---|---|
| emergency_intakes | client_id:client_profiles,area_id:service_areas? | category,summary,immediate_danger,mode,city_code | index client/update time | owner |
| urgent_opt_ins | lawyer_id:lawyer_profiles | accepting,modes,area_codes | unique lawyer | owner and eligibility |
| urgent_presence | lawyer_id:lawyer_profiles | heartbeat_at,expires_at | unique lawyer; expiry index | server clock only |
| emergency_requests | intake_id:emergency_intakes,client_id:client_profiles | state,mode,category,area_code | index client/state/time; mode and category snapshot | owner and scoped attempt projection |
| emergency_request_attempts | request_id:emergency_requests,lawyer_id:lawyer_profiles,service_id:service_offerings,quote_id:booking_quotes | state,expires_at,accepted_at | unique quote; one pending or accepted attempt per request; index lawyer/state/expiry | request owner and target |
| emergency_status_events | request_id:emergency_requests,attempt_id:emergency_request_attempts?,actor_id:user_profiles? | from_state,to_state,sequence | unique request/sequence; append only | owner and appropriate target |
| attendance_events | attempt_id:emergency_request_attempts,actor_id:user_profiles | stage,sequence | unique attempt/sequence; append only | accepted on-site parties |
| location_grants | attempt_id:emergency_request_attempts,owner_id:user_profiles,recipient_id:user_profiles,consent_id:user_consents | expires_at,revoked_at | one unrevoked grant per attempt/owner/recipient; distinct parties | grant parties |
| location_updates | grant_id:location_grants | latitude,longitude,accuracy_m,observed_at,received_at,expires_at | bounds and expiry checks; index grant/received and expiry | active grant audience only |
| communication_sessions | attempt_id:emergency_request_attempts | provider,provider_ref,mode,expires_at,state | unique provider/reference; one open session per attempt | accepted remote parties |

## Cases

| Table | Foreign keys | Domain columns | Constraints and indexes | Ownership |
|---|---|---|---|---|
| booking_quotes | service_id:service_offerings,fee_version_id:service_fee_versions | amount_minor,currency,scope,duration_minutes,terms_version,snapshot_at | composite FK fee version/service; immutable | booking parties |
| engagements | planned_request_id:planned_booking_requests?,urgent_attempt_id:emergency_request_attempts?,quote_id:booking_quotes,client_id:client_profiles,lawyer_id:lawyer_profiles | policy_version,requires_prepayment,state | exclusive source; unique each source and quote | trusted orchestrator and parties |
| cases | engagement_id:engagements,completion_requested_by:user_profiles? | status,next_message_sequence,completion_requested_at | unique engagement; positive sequence | participants and scoped staff |
| case_participants | case_id:cases,user_id:user_profiles | party_kind,revoked_at | unique case/user; index user/case | case service |
| case_access_grants | case_id:cases,user_id:user_profiles,ticket_id:support_tickets | scope,expires_at,revoked_at | index case/user/expiry; matching ticket case | explicit time-limited staff grant |
| case_milestones | case_id:cases | title,due_at,status | index case/due | parties, lawyer writes |
| appointments | case_id:cases,planned_request_id:planned_booking_requests? | starts_at,ends_at,mode | unique planned source; index case/start | case projection |
| case_deliverables | case_id:cases,milestone_id:case_milestones?,document_id:documents? | title,state | index case/state; same case across links | case parties |
| messages | case_id:cases,sender_id:user_profiles | sequence,body,sent_at | unique case/sequence; composite membership FK | participants |
| message_reads | case_id:cases,user_id:user_profiles | last_sequence | unique case/user; monotonic | reader only |
| documents | owner_id:user_profiles,case_id:cases?,application_id:verification_applications? | bucket,object_key,filename,mime,byte_count,sha256,state | exclusive parent; unique bucket/object; index case/state and application/state | parent ACL and scoped file rules |
| document_permissions | document_id:documents,grantee_id:user_profiles | scope,expires_at,revoked_at | one unrevoked grant per document/grantee/scope; grant cannot extend parent ACL | document service |

## Finance and delivery

| Table | Foreign keys | Domain columns | Constraints and indexes | Ownership |
|---|---|---|---|---|
| payment_intents | engagement_id:engagements,payer_id:user_profiles | provider,merchant_ref,provider_ref,status,amount_minor,currency | unique merchant ref and provider/reference; one open or captured payment per engagement | payer and finance |
| payment_events | payment_id:payment_intents? | provider,event_ref,payload_digest,result,occurred_at | unique provider/event ref; append only | finance service |
| refund_requests | payment_id:payment_intents,requested_by:user_profiles,decided_by:user_profiles? | reason,provider_ref,amount_minor,status | unique provider ref within payment provider; enforce refundable balance under lock | payer and finance |
| financial_ledger_entries | payment_id:payment_intents,event_id:payment_events,refund_id:refund_requests?,lawyer_id:lawyer_profiles | entry_kind,direction,amount_minor,currency | unique event/kind/direction; index lawyer/time; append only | finance and own earnings projection |
| invoices | payment_id:payment_intents | receipt_number,issued_at,amount_minor,currency | unique payment and receipt number | payer and finance |
| payout_records | lawyer_id:lawyer_profiles | provider,provider_ref,status,amount_minor,currency | unique provider/reference; index lawyer/time | finance and beneficiary |
| payout_allocations | payout_id:payout_records,ledger_entry_id:financial_ledger_entries | amount_minor | unique payout/entry; allocation capped under lock | finance |
| reviews | case_id:cases,client_id:client_profiles | rating,comment,status | unique case/client; rating 1–5 | author, moderator and published projection |
| support_tickets | reporter_id:user_profiles?,case_id:cases?,assignee_id:user_profiles? | reply_email,subject,body,status | index assignee/state and reporter/time | owner and scoped support |
| disputes | ticket_id:support_tickets,case_id:cases,opened_by:user_profiles | status | unique ticket; one active dispute per case | parties and assigned support |
| outbox_events | - | aggregate_type,aggregate_id,aggregate_version,kind,recipient_refs,state,retry_at,lease_until | unique aggregate type/id/version/kind; due index | service only |
| notifications | recipient_id:user_profiles,outbox_id:outbox_events | kind,resource_id,read_at | unique recipient/outbox; index recipient/creation time | recipient only |
| notification_delivery_attempts | notification_id:notifications | channel,attempt_no,state,next_retry_at | unique notice/channel/attempt; due index | delivery service |
| realtime_topic_grants | user_id:user_profiles | topic,resource_type,resource_id,expires_at,revoked_at | unique user/topic; expiry index | server writes, current scope enforced |

## Enforcement

- Apply exactly-one checks to alternative source/parent columns. Validate client, lawyer, service, quote and parent consistency with composite FKs where possible and transactional checks for cross-domain invariants. Confirm booking quote matches its service fee version. Insert the unique case, participant membership, appointment projection and outbox event in the engagement activation transaction.
- Use an exclusive range constraint on `capacity_holds` for concurrent held or committed ranges for the same lawyer. Order timestamps and use half-open ranges. Planned and urgent actions acquire the same lawyer lock before altering capacity. Expired holds are released under that lock before overlap checks. A proposed replacement may reuse the original hold for overlapping time via an atomic swap on acceptance; any conflicting unrelated commitment causes the proposal decision to fail without dismantling the original.
- Use a consistent lock order for source, lawyer, engagement and finance rows. Verify webhook identity, merchant reference, amount and currency. Lock the payer intent before reserving or releasing refundable balance. Never derive earnings from checkout redirects.
- Use one copy of the 38 canonical areas in blueprint §7. Give them immutable IDs/slugs and use controlled seed revisions. Admin mappings and aliases preserve canonical identity.
- Private application tables have zero browser grants. Default-deny any exposed relation with RLS. Backend checks remain mandatory, including when using trusted credentials. Storage and Realtime authorization are separately enforced at the provider boundary. See [roles](roles.md).
- Store absolute time in UTC. Use `Asia/Karachi` as the default display zone. Validate calendar timezone conversion and schedule exceptions. Delete short-lived data per approved retention and revoke active access independently of deletion.
