export type VerificationState = "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

export type VerificationSummary = { id: string; version: number; state: VerificationState; submittedAt: string | null };
export const evidence = {
  IDENTITY: "Legacy identity document",
  PROFESSIONAL_PORTRAIT: "Professional portrait",
  CNIC_FRONT: "CNIC front",
  CNIC_BACK: "CNIC back",
  BAR_ENROLLMENT: "Bar Council enrollment certificate",
  BAR_CARD: "Current Bar Association card or license",
  SUPERIOR_COURT_SANAD: "High Court or Supreme Court sanad",
  CHAMBER_ADDRESS_PROOF: "Chamber address proof or letterhead",
  TAXPAYER_CERTIFICATE: "FBR active taxpayer certificate",
} as const;
export const requiredEvidence = ["PROFESSIONAL_PORTRAIT", "CNIC_FRONT", "CNIC_BACK", "BAR_ENROLLMENT", "BAR_CARD"] as const;

export type VerificationDocument = { id: string; kind: keyof typeof evidence; mime: string; size: number };

export type Application = VerificationSummary & {
  profile: {
    fullName: string | null; contactPhone: string | null; city: string | null; jurisdiction: string | null;
    designation: string | null; chamberAddress: string | null; chamberPhone: string | null; whatsapp: string | null;
    languages: string[] | null; consultationModes: string[] | null;
    experienceYears: number | null; experienceDetails: string | null; practiceAreas: string[]; servicesActive: boolean;
  };
  credential: {
    highCourtDate: string | null; supremeCourtDate: string | null; barMembership: string | null; ntn: string | null;
    council: string; enrollmentNumber: string; enrollmentDate: string; eligibility: string;
  } | null;
  documents: VerificationDocument[];
  history: { decision: VerificationState; reason: string; createdAt: string }[];
};
