import { accessToken } from "@/lib/auth/server";
import { parseApiOrigin } from "@/lib/config";

export type Area = { id: number; slug: string; name: string; aliases: string[] };
export type Offering = {
  id: string; name: string; areaSlug: string; areaName: string; scope: string; coverage: string[];
  modes: string[]; durationMinutes: number; published: boolean; version: number;
  feeVersionId: string; amountMinor: number; currency: "PKR";
};
export type Lawyer = {
  id: string; displayName: string; city: string; jurisdiction: string; experienceYears: number; services: Offering[];
  reviewCount?:number; averageRating?:number|null;
};
export type Window = { id: string; mode: string; startsAt: string; endsAt: string; active: boolean; version: number };
export type Intake = { id: string; areaSlug: string; summary: string; confirmed: boolean; version: number };
export type Page<T> = { items: T[]; nextOffset: number | null };

export const modes = [{value:"PHONE",label:"Phone"},{value:"VIDEO",label:"Video"},{value:"ON_SITE",label:"On site"}] as const;
export const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function catalogRequest(path: string, { authenticated = false, method = "GET", body, idempotencyKey }: {
  authenticated?: boolean; method?: "GET" | "POST" | "PATCH"; body?: object; idempotencyKey?: string;
} = {}) {
  const token = authenticated ? await accessToken() : null;
  if (authenticated && !token) return new Response(null, { status: 401 });
  const origin = parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
  try {
    return await fetch(`${origin}/api/v1${path}`, {
      method, cache: "no-store", signal: AbortSignal.timeout(6500),
      headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return null;
  }
}

export async function getCatalog<T>(path: string, authenticated = false) {
  const response = await catalogRequest(path, { authenticated });
  return response?.ok ? { data: await response.json() as T, status: response.status }
    : { data: null, status: response?.status ?? 503 };
}

export function fee(amountMinor: number) {
  return new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" }).format(amountMinor / 100);
}

export function localTime(value: string) {
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short",
  }).format(new Date(value));
}
