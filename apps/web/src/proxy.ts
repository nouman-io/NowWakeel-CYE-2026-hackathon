import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { authConfig, SESSION_MAX_AGE_SECONDS, sessionOptions } from "@/lib/auth/config";
import { identityRequest, type Identity } from "@/lib/auth/identity";
import { returnPath } from "@/lib/auth/return-path";
import { emergencyDefaultsHeader, encodeEmergencyDefaults } from "@/lib/auth/emergency-defaults";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const area = request.nextUrl.searchParams.get("area");
  const destination = (path === "/client/non-emergency/intake" && area
    ? returnPath(`${path}?area=${area}`) : null) ?? returnPath(path);
  let response = NextResponse.next({ request });

  function move(pathname: string, params: Record<string, string> = {}) {
    const target = request.nextUrl.clone();
    target.pathname = pathname;
    target.search = new URLSearchParams(params).toString();
    const redirect = NextResponse.redirect(target, 303);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  const login = () => move("/auth/login", destination ? { next: destination } : {});
  const config = authConfig();
  if (!config) return login();
  const auth = createServerClient(config.url, config.key, {
    cookieOptions: sessionOptions(),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        for (const { name, value } of cookies) request.cookies.set(name, value);
        const previous = response.cookies.getAll();
        response = NextResponse.next({ request });
        for (const cookie of previous) response.cookies.set(cookie);
        for (const { name, value, options } of cookies) {
          response.cookies.set(name, value, {
            ...sessionOptions(),
            ...options,
            maxAge: options?.maxAge === 0 ? 0 : SESSION_MAX_AGE_SECONDS,
          });
        }
      },
    },
  });

  const sessionStarted = performance.now();
  const { data, error } = await auth.auth.getSession();
  const sessionDuration = performance.now() - sessionStarted;
  if (error || !data.session) return login();
  // The cookie supplies a token only. FastAPI verifies it and reads current roles.
  const identityStarted = performance.now();
  const identity = await identityRequest<Identity>("/me", data.session.access_token);
  const identityDuration = performance.now() - identityStarted;
  if (!identity.data) {
    if (identity.status === 401) return login();
    return move("/auth/verify", { error: identity.status === 403 ? "restricted" : "unavailable" });
  }

  const { roles, bookingsRestricted } = identity.data.permissions;
  if (path.startsWith("/client/")) {
    if (!identity.data.profileComplete) return move("/auth/complete-profile", destination ? { next: destination } : {});
    if (bookingsRestricted && /^\/client\/(?:non-emergency|emergency)(?:\/|$)/.test(path)) {
      return move("/client/dashboard", { error: "bookings" });
    }
  }
  if (path.startsWith("/lawyer/") && !roles.includes("lawyer") &&
      path !== "/lawyer/onboarding" && path !== "/lawyer/verification") {
    return move("/lawyer/verification");
  }
  if (path.startsWith("/admin/") && !roles.includes("admin")) {
    const reviewerPage = path === "/admin/dashboard" || path === "/admin/profile" || /^\/admin\/verifications(?:\/|$)/.test(path);
    if (!roles.includes("reviewer") || !reviewerPage) return move("/auth/verify", { error: "role" });
  }
  if (path === "/client/emergency/start") {
    // Forward only display defaults from the identity already verified by the guard.
    // Always replace the incoming header and preserve any refreshed session cookies.
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(emergencyDefaultsHeader, encodeEmergencyDefaults(identity.data));
    const cookies = response.cookies.getAll();
    response = NextResponse.next({ request: { headers: requestHeaders } });
    for (const cookie of cookies) response.cookies.set(cookie);
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.append("Server-Timing", `session;dur=${sessionDuration.toFixed(1)}, identity;dur=${identityDuration.toFixed(1)}`);
  return response;
}

export const config = {
  matcher: ["/client/:path*", "/lawyer/:path*", "/admin/:path*", "/auth/complete-profile"],
};
