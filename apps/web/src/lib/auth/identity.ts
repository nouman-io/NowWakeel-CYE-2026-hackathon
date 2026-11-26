import { parseApiOrigin } from "@/lib/config";

export type Identity = {
  id: string;
  displayName: string | null;
  city: string | null;
  language: "en" | "ur" | null;
  mobileNumber: string | null;
  district: string | null;
  province: string | null;
  streetAddress: string | null;
  postalCode: string | null;
  cnicLast4: string | null;
  verified: boolean;
  profileComplete: boolean;
  permissions: { roles: string[]; capabilities: string[]; restricted: boolean; bookingsRestricted: boolean };
};

export type DashboardRecord = { id: string; state: string };
export type Dashboard = { planned: DashboardRecord[]; urgent: DashboardRecord[]; cases: DashboardRecord[]; unread: number };

type IdentityPath = "/me" | "/me/profile" | "/me/permissions" | "/me/consents" | "/client/dashboard" | "/admin/operations";

export async function identityRequest<T>(
  path: IdentityPath, token: string, method: "GET" | "PATCH" | "POST" = "GET", body?: object,
): Promise<{ data: T; status: 200 } | { data: null; status: number }> {
  const origin = parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
  try {
    const response = await fetch(`${origin}/api/v1${path}`, {
      method,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) return { data: null, status: response.status };
    return { data: await response.json() as T, status: 200 };
  } catch {
    return { data: null, status: 503 };
  }
}

export function homeFor(identity: Identity) {
  if (identity.profileComplete) return "/client/dashboard";
  if (identity.permissions.roles.some((role) => role === "admin" || role === "reviewer")) return "/admin/dashboard";
  if (identity.permissions.roles.includes("lawyer")) return "/lawyer/dashboard";
  if (identity.permissions.capabilities.includes("lawyer:onboarding")) return "/lawyer/onboarding";
  return "/auth/complete-profile";
}
