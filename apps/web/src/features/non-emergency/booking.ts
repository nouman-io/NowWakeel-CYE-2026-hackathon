import { getCatalog } from "@/lib/catalog/api";

export const prefix = "/non-emergency";
export type Slot = { windowId: string; mode: string; startsAt: string; endsAt: string };
export type Booking = {
  id: string; intakeId: string; serviceId: string; lawyerId: string; viewer: "client" | "lawyer";
  state: string; version: number; brief: string; startsAt: string; endsAt: string; mode: string;
  expiresAt: string | null; proposal: { startsAt: string; endsAt: string; expiresAt: string } | null;
  quote: { feeVersionId: string; serviceName: string; scope: string; amountMinor: number; currency: "PKR" };
  paymentStatus: string; history: { state: string; version: number; occurredAt: string }[];
  cancellationReason: string | null;
  canCancel: boolean; canComplete: boolean;
  caseHandoff: { status: "READY" | "AWAITING_PAYMENT" | "UNAVAILABLE"; bookingId: string };
};

export function pakistanDay() {
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Karachi",dateStyle:"short"}).format(new Date());
}

export function slotQuery(from: string, days: number, serviceId: string, requestId?: string, mode?: string) {
  const start = Date.parse(`${from}T00:00:00+05:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !Number.isFinite(start)) return null;
  const query = new URLSearchParams({ serviceId, startsFrom: new Date(start).toISOString(),
    startsBefore: new Date(start + days * 86400000).toISOString() });
  if (requestId) query.set("requestId", requestId);
  if (mode) query.set("mode", mode);
  return query;
}

export function getBooking(id: string) {
  return getCatalog<Booking>(`${prefix}/requests/${id}`, true);
}
