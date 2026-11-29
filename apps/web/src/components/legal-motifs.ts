export type LegalMotif =
  | "advocate" | "case-file" | "courthouse" | "location" | "appointment"
  | "credentials" | "wallet" | "messages" | "audit" | "briefcase" | "support"
  | "law-book" | "bell" | "agreement" | "settings" | "profile" | "mediation"
  | "family-law" | "real-estate" | "corporate-law" | "civil-litigation" | "urgent-assistance"
  | "consultation-room" | "practice-neighbourhood";

const topics: ReadonlyArray<[RegExp, LegalMotif]> = [
  [/\/(emergency|urgent|urgent-help)(\/|$)/, "location"],
  [/\/(client-verifications|verifications|verification|verify|complete-profile)(\/|$)/, "credentials"],
  [/\/(bookings|calendar|appointment|operations)(\/|$)/, "appointment"],
  [/\/(fees|payments|earnings)(\/|$)/, "wallet"],
  [/\/(messages)(\/|$)/, "messages"],
  [/\/(audit|metrics|content)(\/|$)/, "audit"],
  [/\/(services|how-it-works)(\/|$)/, "briefcase"],
  [/\/(support|help|contact)(\/|$)/, "support"],
  [/\/(catalog|practice-areas)(\/|$)/, "law-book"],
  [/\/(notifications)(\/|$)/, "bell"],
  [/\/(legal|review)(\/|$)/, "agreement"],
  [/\/(settings)(\/|$)/, "settings"],
  [/\/(profile|users)(\/|$)/, "profile"],
  [/\/(disputes|feedback)(\/|$)/, "mediation"],
  [/\/(cases|documents)(\/|$)/, "case-file"],
  [/^\/lawyers(\/|$)/, "advocate"],
  [/\/non-emergency(\/|$)/, "briefcase"],
];

export function legalMotifForPath(pathname: string): LegalMotif {
  return topics.find(([pattern]) => pattern.test(pathname))?.[1] ??
    (pathname.startsWith("/lawyer/") ? "advocate" : "courthouse");
}
