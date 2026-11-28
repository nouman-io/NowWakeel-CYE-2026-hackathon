import { getCatalog } from "@/lib/catalog/api";
export { categoryLabel, modeLabel, urgentRoot } from "./constants";

export const urgentApi = "/emergency";
export type BroadcastState = "IDLE" | "BROADCASTING" | "CHOSEN" | "EXPIRED" | "CANCELLED";
export type Intake = {
  id: string; version: number; category: string; situation: string; mode: string;
  city: string; district: string | null; address: string | null;
  latitude: number | null; longitude: number | null;
  searchLatitude: number | null; searchLongitude: number | null;
  radiusKm: number; offeredAmountMinor: number | null;
  shareLocation: boolean; allowRouting: boolean;
  broadcastState?: BroadcastState; broadcastExpiresAt?: string | null;
};
export type Quote = {
  lawyerId: string; serviceId: string; feeVersionId: string; displayName: string; serviceName: string;
  scope: string; amountMinor: number; currency: "PKR"; durationMinutes: number;
  distanceKm?: number | null; latitude?: number | null; longitude?: number | null; locationFresh?: boolean;
};
export type OnlineLawyerPin = {
  lawyerId: string; displayName: string;
  latitude: number | null; longitude: number | null;
  distanceKm: number | null; locationFresh: boolean;
  amountMinor: number | null; serviceName: string | null;
};
export type BroadcastOffer = {
  id: string; intakeId: string; lawyerId: string; displayName: string;
  serviceId: string; serviceName: string; publishedAmountMinor: number; offeredAmountMinor: number;
  currency: "PKR"; durationMinutes: number; kind: "ACCEPT" | "COUNTER" | "DECLINED";
  note: string | null; distanceKm: number | null;
  lawyerLatitude: number | null; lawyerLongitude: number | null;
  state: string; version: number; expiresAt: string; createdAt: string;
};
export type DispatchView = {
  intake: Intake;
  candidates: Quote[];
  offers: BroadcastOffer[];
  activeRequestId: string | null;
};
export type BroadcastFeedItem = {
  intakeId: string; category: string; mode: string; city: string; district: string | null;
  situation: string; offeredAmountMinor: number | null; radiusKm: number;
  distanceKm: number | null; clientLatitude: number | null; clientLongitude: number | null;
  broadcastExpiresAt: string; matchedServiceId: string; publishedAmountMinor: number;
  myOffer: BroadcastOffer | null; acceptedRequestId: string | null;
};
export type Summary = { id: string; state: string; city: string; mode: string; category: string; createdAt: string; expiresAt: string };
export type UrgentRequest = Omit<Summary, "createdAt"> & {
  intakeId: string; version: number; viewer: "client" | "lawyer"; district: string | null;
  situation: string | null; quote: Quote; progress: string | null; handoff: "READY" | "UNAVAILABLE";
  meeting: { address: string; latitude: number | null; longitude: number | null } | null;
  phone: string; video: string; liveTracking: string; history: { event: string; occurredAt: string }[];
};
export type Presence = {
  accepting: boolean; fresh: boolean; categories: string[]; modes: string[]; heartbeatAt: string | null;
  latitude: number | null; longitude: number | null; accuracyM: number | null;
  locationUpdatedAt: string | null; locationFresh: boolean;
};
export type ActiveTripSummary = {
  requestId: string; intakeId: string; category: string; mode: string; state: string;
  city: string; district: string | null; situation: string | null; amountMinor: number;
  progress: string | null; meetingAddress: string | null;
  clientLatitude: number | null; clientLongitude: number | null; allowRouting: boolean;
};
export type RadarView = { presence: Presence; items: BroadcastFeedItem[]; activeTrip?: ActiveTripSummary | null };

export const intakeLookup = (id: string) => getCatalog<Intake>(`${urgentApi}/intakes/${id}`, true);
export const dispatchLookup = (id: string) => getCatalog<DispatchView>(`${urgentApi}/intakes/${id}/dispatch`, true);
export const requestLookup = (id: string) => getCatalog<UrgentRequest>(`${urgentApi}/requests/${id}`, true);
