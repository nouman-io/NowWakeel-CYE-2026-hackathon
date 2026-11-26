const destinations = [
  /^\/client\/non-emergency\/intake\?area=[a-z0-9-]{1,120}$/,
  /^\/client\/(?:dashboard|profile|settings|bookings|notifications|support|cases|payments)$/,
  /^\/client\/non-emergency\/(?:start|intake|lawyers|appointment|review)$/,
  /^\/client\/emergency\/(?:start|details|location|available-lawyers|requests)$/,
  /^\/admin\/client-verifications(?:\/[0-9a-f-]{36})?$/i,
  /^(?:\/client\/(?:cases|payments|support|non-emergency\/(?:lawyers|requests)|emergency\/(?:lawyers|requests))|\/lawyer\/(?:cases|requests|urgent)|\/admin\/(?:verifications|users))\/[0-9a-f-]{36}(?:\/(?:messages|documents|feedback|tracking))?$/i,
  /^\/lawyer\/(?:onboarding|verification|dashboard|profile|services|requests|urgent|calendar|cases|earnings|settings|notifications)$/,
  /^\/admin\/(?:dashboard|profile|verifications|users|catalog|operations|disputes|payments|audit|settings|metrics|support|content)$/,
];

export function returnPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 200) return null;
  return destinations.some((pattern) => pattern.test(value)) ? value : null;
}
