import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { authClient } from "@/lib/auth/server";
import { sessionOptions, siteOrigin } from "@/lib/auth/config";
import { homeFor, identityRequest, type Identity } from "@/lib/auth/identity";
import { returnPath } from "@/lib/auth/return-path";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const hash = params.get("token_hash");
  const type = params.get("type");
  const next = returnPath(params.get("next"));

  function move(path: string, query: Record<string, string> = {}) {
    const url = new URL(path, siteOrigin());
    url.search = new URLSearchParams(query).toString();
    return NextResponse.redirect(url, {
      status: 303,
      headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
    });
  }

  if ((!code && !hash) || (code && hash) || (code?.length ?? 0) > 1024 || (hash?.length ?? 0) > 1024) {
    return move("/auth/verify", { error: "invalid" });
  }
  const auth = await authClient(true);
  if (!auth) return move("/auth/verify", { error: "unavailable" });
  const jar = await cookies();
  const recovery = hash
    ? type === "recovery"
    : params.get("intent") === "recovery" && jar.has("wakeelnow-recovery-pending");

  if (hash && type !== "email" && type !== "signup" && type !== "recovery") {
    return move("/auth/verify", { error: "invalid" });
  }
  const outcome = code
    ? await auth.auth.exchangeCodeForSession(code)
    : await auth.auth.verifyOtp({ token_hash: hash!, type: recovery ? "recovery" : "email" });
  if (outcome.error || !outcome.data.session) return move("/auth/verify", { error: "invalid" });

  const identity = await identityRequest<Identity>("/me", outcome.data.session.access_token);
  if (!identity.data) {
    await auth.auth.signOut({ scope: "local" });
    return move("/auth/verify", { error: identity.status === 403 ? "restricted" : "unavailable" });
  }
  jar.delete("wakeelnow-recovery-pending");
  jar.delete("wakeelnow-recovery");
  if (recovery) {
    jar.set("wakeelnow-recovery", identity.data.id, { ...sessionOptions(), maxAge: 900 });
    return move("/auth/recover");
  }
  const home = homeFor(identity.data);
  if (next === "/lawyer/onboarding" || next === "/lawyer/verification") return move(next);
  if (home === "/auth/complete-profile") return move(home, next ? { next } : {});
  return move(next ?? home);
}
