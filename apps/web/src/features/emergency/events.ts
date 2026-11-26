export type UrgentSignal = { requestId: string; version: number };
export const urgentRefreshEvent = "wakeelnow:urgent-refresh";
export const urgentPositionEvent = "wakeelnow:urgent-position";
export const urgentCallEvent = "wakeelnow:urgent-call";
export const caseEvent = "wakeelnow:case";
export const urgentConnectedEvent = "wakeelnow:urgent-connected";

export function urgentSignal(value: unknown): UrgentSignal | null {
  if (!value || typeof value !== "object" || !("requestId" in value) || !("version" in value)) return null;
  const { requestId, version } = value;
  if (typeof requestId !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(requestId)
      || typeof version !== "number" || !Number.isSafeInteger(version) || version < 1) return null;
  return { requestId, version };
}
