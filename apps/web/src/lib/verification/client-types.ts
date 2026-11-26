export type ClientVerification = {
  id: string;
  state: "SUBMITTED" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";
  version: number;
  legalName: string;
  submittedAt: string;
  reason: string | null;
};
