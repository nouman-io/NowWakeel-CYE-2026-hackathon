export type UrgentMode = "phone" | "video" | "on-site";

export type UrgentCategory =
  | "police-arrest"
  | "property-eviction"
  | "family-safety-protection"
  | "court-deadlines"
  | "accident-liability"
  | "business-regulatory"
  | "cybercrime-digital-threats"
  | "other-urgent";

export type UrgentDetails = {
  category: UrgentCategory;
  mode: UrgentMode;
  sampleSituation: string;
  city: string;
};
