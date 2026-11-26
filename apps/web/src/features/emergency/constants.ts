export const categories=[
  ["police-arrest","Police & Arrest"],["property-eviction","Property & Eviction"],
  ["family-safety-protection","Family Safety & Protection"],["court-deadlines","Court & Deadlines"],
  ["accident-liability","Accident & Liability"],["business-regulatory","Business & Regulatory"],
  ["cybercrime-digital-threats","Cybercrime & Digital Threats"],["other-urgent","Other Urgent Matters"],
] as const;
export const urgentRoot = "/client/emergency";
export const urgentModes=[["PHONE","Phone"],["VIDEO","Video"],["ON_SITE","On site"]] as const;
export function categoryLabel(slug: string) {
  return categories.find(([value]) => value === slug)?.[1] ?? slug;
}
export function modeLabel(value: string) {
  return urgentModes.find(([mode]) => mode === value)?.[1] ?? value;
}
