# Phase 5 lawyer portal audit

## Onboarding flow

```mermaid
flowchart LR
    A[Lawyer signup] --> B[Existing email confirmation or Google sign-in]
    B --> C[Start or resume private application]
    C --> D[Professional profile]
    D --> E[Bar enrollment]
    E --> F[Verification documents]
    F --> G[Practice areas]
    G --> H[Review and declare]
    H --> I[Submitted]
    I --> J[Under review]
    J --> K[Changes requested]
    K --> C
    J --> L[Rejected]
    J --> M[Approved]
    M --> N[Existing professional access activation]
    N --> O[Services and availability]
```

Progress markers reflect saved application data. Section edits use the server draft and its version. Save and exit writes the current section and opens verification status. Document changes use the existing private upload and authorized preview endpoints.

## Verification requirements

| Stage | Existing data and requirements |
| --- | --- |
| Registration | Professional email or existing Google flow, password and confirmation for email signup, existing terms acceptance and email verification. |
| Professional profile | Legal name, designation, mobile contact, supported Punjab location, chamber address and direct line, WhatsApp, and languages. |
| Bar enrollment | Council, certificate number, lower-court enrollment date, active eligibility, and bench or jurisdiction. Higher-court dates are conditional on designation and chronological. Bar membership and NTN are optional. |
| Documents | Portrait (JPEG/PNG, up to 5 MiB), both CNIC sides, enrollment certificate and bar card (PDF/JPEG/PNG, up to 20 MiB each). Superior court sanad is conditional. Chamber address proof and taxpayer certificate are optional. |
| Practice | Up to ten existing practice areas, years of experience including zero, biography, and existing consultation modes. Service fees and availability are managed separately. |
| Review | Saved requirement checklist, editable section links, manual review declaration, and server validation of completeness and eligibility. |
| Status | Draft, submitted, under review, changes requested, rejected, and approved. Reasons and dates come from the existing history. Only server-approved accounts can activate professional access. |

## Route inventory

| Route | Source finding and action |
| --- | --- |
| `/auth/signup/lawyer` | PARTIAL — existing email, password and Google controls were styled. Added concise registration guidance and made the manual review sequence visible on demand. |
| `/auth/verify`, `/auth/complete-profile` | Shared auth entry points. Preserved existing auth screens. Live role handoff is blocked pending isolated access. |
| `/lawyer/onboarding` | FAIL — replaced the workspace framing and basic application presentation with a dedicated introduction and progress workspace. |
| `/lawyer/onboarding?step=profile` | PARTIAL — compact fixed region and dependent location selectors in a responsive form grid. |
| `/lawyer/onboarding?step=credentials` | PARTIAL — grouped credential fields and clearer draft actions. |
| `/lawyer/onboarding?step=documents` | FAIL — replaced bare file inputs with private document cards, drag and drop, file checks, upload state and authorized previews. |
| `/lawyer/onboarding?step=practice` | FAIL — replaced the basic checkbox list with a searchable selection grid, counts and removable selections. |
| `/lawyer/onboarding?step=review` | PARTIAL — added section requirements and edit actions before declaration. |
| `/lawyer/verification` | PARTIAL — added a focused status surface with guidance tailored to the recorded status and reviewer feedback. |
| `/lawyer/dashboard` | Existing styled dashboard and activity cards retained. |
| `/lawyer/profile` | Existing structured profile retained. Professional application edits continue through onboarding. |
| `/lawyer/services` | PARTIAL — grouped new and existing service editors, replaced oversize fixed-region fieldsets, and styled the empty state. |
| `/lawyer/calendar` | PARTIAL — grouped date and availability actions, existing records and the empty state. |
| `/lawyer/requests` | Existing booking list and status indicators retained. Populated authorized data is blocked. |
| `/lawyer/requests/[id]` | Existing summary and response controls retained. Accept, decline and reschedule with real records are blocked. |
| `/lawyer/urgent` | Existing driver console, location states and map retained. Live GPS and emergency operations are blocked. |
| `/lawyer/urgent/[id]` | Existing trip, arrival and tracking interface retained. Active trip verification is blocked. |
| `/lawyer/cases` | PARTIAL — reused the styled case filter and result treatment. |
| `/lawyer/cases/[id]` | PARTIAL — reused activity presentation for planned cases. Emergency case presentation retained. |
| `/lawyer/cases/[id]/messages` | PARTIAL — reused styled planned-case composer, message layout and timestamps. Emergency case presentation retained. |
| `/lawyer/cases/[id]/documents` | PARTIAL — reused styled planned-case document controls and records. Emergency case presentation retained. |
| `/lawyer/earnings` | PARTIAL — grouped exact PKR amounts and ledger items from existing demo data. |
| `/lawyer/notifications` | PARTIAL — reused existing notification item, timestamp and read-state styles. |
| `/lawyer/settings` | Existing settings panels retained. |
| Lawyer support | No dedicated lawyer support route exists. Existing public account help is available. |

## Capability boundaries

The existing APIs provide section draft saves and document replacement. They do not provide document deletion, upload byte progress, stored filenames, or a rejected-application restart. The picker clears locally selected files and shows indeterminate progress while uploading. The browser keeps selected files in memory until upload or navigation. It uses no persistent browser storage for verification materials. The reviewer reasons remain verbatim.

## Verification results

- Production Next.js build and TypeScript passed. ESLint passed. All six web unit tests passed.
- Chrome rendered lawyer registration, all five application stages and verification status at 1920, 1440, 1280, 1024, 768, 390 and 360 px with no page-level horizontal overflow.
- The isolated API fixture verified failed-save recovery with input retained, saving and continuing, saving and exiting, catalog search and selection, invalid-file feedback, upload request handling, declaration and submission, and the five post-draft status presentations.
- Chrome also rendered lawyer services, availability, profile, settings, the planned-request and emergency entry states, the planned-case list and detail, messages, documents, notifications, and the earnings empty state. Dynamic requests without fixture records rendered the existing unavailable state.
- Desktop and mobile before-and-after captures cover registration, the five draft stages and verification. The approved lawyer dashboard mobile baseline matched byte for byte. Homepage and client dashboard fixture images were not byte-identical, so visual parity is unverified there. Admin visual parity is unverified.
- Screenshots are bundled in the local temp file `wakeelnow-lawyer-audit-screenshots.zip`.
- Live signup, email confirmation, real document storage, reviewer claim and correction or approval, real appointment changes, and active emergency operations are BLOCKED without authorized isolated accounts and data. Fixture results exercise the frontend and its request handling. Production authorization and persistence were not exercised.

## Modified sources

- Registration and shared style entry points under `apps/web/src`: `app/(auth)/auth/signup/lawyer/page.tsx`, `components/auth.module.css`, `components/workspace/workspace-shell.tsx`.
- Application and status: `app/lawyer/onboarding/{page.tsx,frame.tsx,loading.tsx,dossier.css}`, `app/lawyer/verification/page.tsx`, `components/verification/{forms.tsx,onboarding-controls.tsx}`.
- Professional management: `app/lawyer/{services/page.tsx,calendar/page.tsx,management.module.css}`, `components/catalog/forms.tsx`, `components/pakistan-location-fields.tsx`.
- Case workspace and earnings: `features/cases/workspace.tsx`, `features/finance/demo.tsx`, `app/client/client-records.module.css`.
