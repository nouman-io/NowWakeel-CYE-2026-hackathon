"use server";

import { verificationRequest } from "@/lib/verification/api";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { siteOrigin, sessionOptions } from "./config";
import { authClient } from "./server";
import { emailChangeAccess } from "./email-change-access";
import { homeFor, identityRequest, type Identity } from "./identity";
import { returnPath } from "./return-path";
import { parseApiOrigin } from "@/lib/config";

export type AuthState = { error?: string; message?: string };
const termsVersion = "v6-development-1";
const recoveryCookie = "wakeelnow-recovery";

function field(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
}

function emailField(data: FormData) {
  const address = field(data, "email").trim();
  return address.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : null;
}

function validPassword(password: string) {
  return password.length >= 8 && password.length <= 72 && new TextEncoder().encode(password).length <= 72;
}

function callbackUrl(next: string | null, recovery = false) {
  const url = new URL("/auth/callback", siteOrigin());
  if (next) url.searchParams.set("next", next);
  if (recovery) url.searchParams.set("intent", "recovery");
  return url.toString();
}

function rateLimited(status?: number) {
  return status === 429 ? { error: "Too many attempts. Wait before trying again." } : null;
}

export async function signUp(_previous: AuthState, data: FormData): Promise<AuthState> {
  const email = emailField(data);
  const password = field(data, "password");
  if (!email || !validPassword(password)) return { error: "Enter a valid email and a password of 8 to 72 bytes." };
  const auth = await authClient(true);
  if (!auth) return { error: "Authentication is unavailable." };
  const next = returnPath(data.get("next"));
  const result = await auth.auth.signUp({ email, password, options: { emailRedirectTo: callbackUrl(next) } });
  if (result.error) return rateLimited(result.error.status) ?? { error: "Registration could not be started. Try again or sign in." };
  if (result.data.session) {
    await auth.auth.signOut({ scope: "local" });
    return { error: "Email confirmation is unavailable. Contact support." };
  }
  const params = new URLSearchParams({ sent: "1" });
  if (next) params.set("next", next);
  redirect(`/auth/verify?${params}`);
}

export async function signUpLawyer(previous: AuthState, data: FormData): Promise<AuthState> {
  if (data.get("password") !== data.get("confirmPassword")) return { error: "Passwords must match." };
  if (data.get("professionalTerms") !== "on") return { error: "Accept the terms before continuing." };
  return signUp(previous, data);
}

export async function signInWithGoogle(_previous: AuthState, data: FormData): Promise<AuthState> {
  const auth = await authClient(true);
  if (!auth) return { error: "Authentication is unavailable." };
  const { data: oauth, error } = await auth.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(returnPath(data.get("next"))), skipBrowserRedirect: true },
  });
  if (error || !oauth.url) return { error: "Google sign-in could not be started. Please try again." };
  redirect(oauth.url);
}

export async function signIn(_previous: AuthState, data: FormData): Promise<AuthState> {
  const email = emailField(data);
  const password = field(data, "password");
  if (!email || !password || password.length > 72) return { error: "Enter a valid email and password." };
  const auth = await authClient(true);
  if (!auth) return { error: "Authentication is unavailable." };
  const result = await auth.auth.signInWithPassword({ email, password });
  if (result.error || !result.data.session) {
    if (result.error?.code === "email_not_confirmed") return { error: "Verify your email before signing in." };
    if (result.error?.code === "invalid_credentials") {
      return { error: "Sign-in failed. Check your email and WakeelNow password. If you signed up with Google or forgot your password, use Forgot password to set a WakeelNow password for this email." };
    }
    if (result.error?.code === "email_provider_disabled" || (result.error?.status ?? 0) >= 500) {
      return { error: "Email and password sign-in is temporarily unavailable. Try again later or contact support." };
    }
    return rateLimited(result.error?.status) ?? { error: "Sign-in failed. Check your email and password and try again." };
  }
  const identity = await identityRequest<Identity>("/me", result.data.session.access_token);
  if (!identity.data) {
    await auth.auth.signOut({ scope: "local" });
    return { error: identity.status === 403 ? "This account cannot sign in." : "Account access could not be verified. Try again." };
  }
  const jar = await cookies();
  jar.delete(recoveryCookie);
  const next = returnPath(data.get("next"));
  if (next === "/lawyer/onboarding" || next === "/lawyer/verification") redirect(next);
  if (!identity.data.profileComplete && homeFor(identity.data) === "/auth/complete-profile") {
    redirect(next ? `/auth/complete-profile?${new URLSearchParams({ next })}` : "/auth/complete-profile");
  }
  redirect(next ?? homeFor(identity.data));
}

export async function resendVerification(_previous: AuthState, data: FormData): Promise<AuthState> {
  const email = emailField(data);
  if (!email) return { error: "Enter a valid email." };
  const auth = await authClient(true);
  if (!auth) return { error: "Authentication is unavailable." };
  const result = await auth.auth.resend({
    type: "signup", email, options: { emailRedirectTo: callbackUrl(returnPath(data.get("next"))) },
  });
  return rateLimited(result.error?.status) ?? (result.error
    ? { error: "Verification email could not be requested. Try again later." }
    : { message: "If the account needs verification, check its inbox for the email." });
}

export async function requestRecovery(_previous: AuthState, data: FormData): Promise<AuthState> {
  const email = emailField(data);
  if (!email) return { error: "Enter a valid email." };
  return sendPasswordSetupLink(email);
}

export async function requestProfilePasswordSetup(): Promise<AuthState> {
  const access = await emailChangeAccess();
  if (!access) return { error: "Password setup is unavailable for this account." };
  return sendPasswordSetupLink(access.email);
}

async function sendPasswordSetupLink(email: string): Promise<AuthState> {
  const auth = await authClient(true, 8000);
  if (!auth) return { error: "Authentication is unavailable." };
  const result = await auth.auth.resetPasswordForEmail(email, { redirectTo: callbackUrl(null, true) });
  if (result.error) return rateLimited(result.error.status) ?? { error: "Password recovery is unavailable. Try again later." };
  (await cookies()).set("wakeelnow-recovery-pending", "1", { ...sessionOptions(), maxAge: 900 });
  return { message: "If the account exists, check its inbox for a password reset link. Open the link in this same browser to continue." };
}

export async function updatePassword(_previous: AuthState, data: FormData): Promise<AuthState> {
  const jar = await cookies();
  const password = field(data, "password");
  if (!validPassword(password)) return { error: "Choose a password of 8 to 72 bytes." };
  if (!jar.get(recoveryCookie)) return { error: "The recovery session expired. Request another link." };
  const auth = await authClient(true, 8000);
  if (!auth) return { error: "Authentication is unavailable." };
  const { data: { session } } = await auth.auth.getSession();
  if (!session || jar.get(recoveryCookie)?.value !== session.user.id) {
    return { error: "The recovery session expired. Request another link." };
  }
  const { error } = await auth.auth.updateUser({ password });
  if (error) return rateLimited(error.status) ?? { error: "Password could not be updated. Try again." };
  jar.delete(recoveryCookie);
  await auth.auth.signOut();
  redirect("/auth/login?reset=1");
}

export async function completeProfile(_previous: AuthState, data: FormData): Promise<AuthState> {
  const auth = await authClient(true);
  const session = (await auth?.auth.getSession())?.data.session;
  if (!session) return { error: "Your session expired. Sign in again." };
  const displayName = field(data, "displayName").trim();
  const city = field(data, "city").trim();
  const language = field(data, "language");
  const accepting = field(data, "terms") === "accepted";
  const details = Object.fromEntries(
    ["mobileNumber", "district", "province", "streetAddress", "postalCode"]
      .filter((name) => data.has(name))
      .map((name) => [name, field(data, name).trim()]),
  );
  if (!displayName || displayName.length > 100 || !city || city.length > 100 || !["en", "ur"].includes(language)) {
    return { error: "Enter your name, city and preferred language." };
  }
  const existing = await identityRequest<Identity>("/me", session.access_token);
  if (!existing.data) return { error: "Account access could not be verified." };
  if (!existing.data.profileComplete && !accepting) return { error: "Accept the development terms to continue." };
  const cnic = field(data, "cnic").trim().replaceAll(/[\s-]/g, "");
  const evidence: { mime: string; content: string }[] = [];
  if (!existing.data.profileComplete) {
    if (!/^[0-9]{13}$/.test(cnic)) return { error: "Enter all 13 digits of your CNIC number." };
    for (const [key, label] of [["cnicFront", "CNIC front"], ["cnicBack", "CNIC back"]]) {
      const file = data.get(key);
      if (!(file instanceof File) || !file.name || !file.size) return { error: `Attach a non-empty file for ${label}.` };
      if (file.size > 5 * 1024 * 1024) return { error: `${label} exceeds 5 MiB. Choose a smaller file.` };
      const bytes = Buffer.from(await file.arrayBuffer());
      const mime = bytes.subarray(0, 5).toString("ascii") === "%PDF-" ? "application/pdf"
        : bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "image/png"
        : bytes.subarray(0, 3).toString("hex") === "ffd8ff" ? "image/jpeg" : null;
      if (!mime) return { error: `${label} must be a PDF, JPEG or PNG. Convert HEIC or WebP photos before uploading.` };
      evidence.push({ mime, content: bytes.toString("base64") });
    }
  }
  const update = await identityRequest<Identity>("/me/profile", session.access_token, "PATCH", {
    displayName, city, language, ...details,
  });
  if (update.status === 422) return { error: "Check the profile fields. Use an international mobile number, a five-digit postal code and a valid location." };
  if (!update.data) return { error: "Profile could not be saved. Try again." };
  if (!update.data.profileComplete) {
    const consent = await identityRequest("/me/consents", session.access_token, "POST", {
      purpose: "TERMS", policyVersion: termsVersion, granted: true,
    });
    if (!consent.data) return { error: "Terms acceptance could not be saved. Try again." };
    const [front, back] = evidence;
    const submitted = await verificationRequest("/me/client-verification", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ legalName: displayName, cnic, front, back }),
    });
    if (!submitted?.ok) {
      if (submitted?.status === 409) return { error: "An application is already on file. Reload to see its status." };
      return { error: "The CNIC evidence could not be submitted. Check the files or try again later." };
    }
    const next = returnPath(data.get("next"));
    redirect(next ? `/auth/complete-profile?${new URLSearchParams({ next })}` : "/auth/complete-profile");
  }
  if (field(data, "editing") === "1" && existing.data.profileComplete) return { message: "Profile saved." };
  redirect(returnPath(data.get("next")) ?? "/client/dashboard");
}

export async function signOut() {
  const auth = await authClient(true);
  const session=(await auth?.auth.getSession())?.data.session;
  if(session){
    const origin=parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
    await Promise.all(["positions","calls"].map(resource=>fetch(`${origin}/api/v1/emergency/${resource}/me`,{
      method:"DELETE",headers:{Authorization:`Bearer ${session.access_token}`},
      cache:"no-store",signal:AbortSignal.timeout(3000),
    }).catch(()=>{})));
  }
  const result = await auth?.auth.signOut({ scope: "local" });
  if (result?.error) redirect("/auth/verify?error=unavailable");
  const jar = await cookies();
  jar.delete(recoveryCookie);
  jar.delete("wakeelnow-recovery-pending");
  redirect("/auth/login");
}
