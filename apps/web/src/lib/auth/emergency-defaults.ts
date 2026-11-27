export const emergencyDefaultsHeader = "x-wakeelnow-emergency-defaults";

type EmergencyDefaults = { city: string | null; district: string | null };

export function encodeEmergencyDefaults({ city, district }: EmergencyDefaults) {
  return encodeURIComponent(JSON.stringify({ city, district }));
}

export function readEmergencyDefaults(value: string | null): EmergencyDefaults | undefined {
  if (!value) return undefined;
  try {
    const defaults = JSON.parse(decodeURIComponent(value));
    const { city, district } = defaults ?? {};
    if ((typeof city === "string" || city === null) && (typeof district === "string" || district === null)) {
      return { city, district };
    }
  } catch {
    // Location defaults are optional.
  }
}
