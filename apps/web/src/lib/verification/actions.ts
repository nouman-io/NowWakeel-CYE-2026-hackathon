"use server";

import { revalidatePath } from "next/cache";
import type { AuthState } from "@/lib/auth/actions";
import { evidence } from "./types";
import { verificationRequest } from "./api";

const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const documentTypes = ["application/pdf", "image/png", "image/jpeg"];
const maxDocumentBytes = 20 * 1024 * 1024;

function value(data: FormData, key: string) {
  const item = data.get(key);
  return typeof item === "string" ? item.trim() : "";
}

function appVersion(data: FormData) {
  const id = value(data, "id");
  const version = Number(value(data, "version"));
  return idPattern.test(id) && Number.isSafeInteger(version) && version > 0 ? { id, version } : null;
}

function json(method: string, body?: object): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined };
}

async function feedback(result: Response | null, ok: string): Promise<AuthState> {
  if (!result || result.status === 401) return { error: "Unable to verify your session. Sign in again and retry." };
  if (result.ok) {
    for (const path of ["/lawyer/onboarding", "/lawyer/verification", "/lawyer/dashboard",
      "/lawyer/services", "/admin/verifications"]) revalidatePath(path);
    revalidatePath("/admin/verifications/[id]", "page");
    return { message: ok };
  }
  const problem = await result.json().catch(() => ({}));
  const messages: Record<string, string> = {
    APPLICATION_INCOMPLETE: "Complete your profile and credentials and upload all required documents. Check your court admission dates and declaration.",
    PROFESSIONAL_ELIGIBILITY_REQUIRED: "Active professional eligibility is required to submit.",
    PRIVATE_STORAGE_UNAVAILABLE: "Private document storage is unavailable. Try again later.",
    DOCUMENT_SCANNER_UNAVAILABLE: "Document scanning is unavailable. Try again later.",
    DOCUMENT_SCAN_REJECTED: "This file did not pass scanning. Choose a different file.",
    DOCUMENT_CONTENT_MISMATCH: "The file content does not match its declared format or size.",
    INVALID_PORTRAIT: "Use a JPEG or PNG portrait up to 5 MiB.",
    DOCUMENT_TOO_LARGE: "The file exceeds 20 MiB (20,971,520 bytes).",
  };
  if (Object.hasOwn(messages, problem.code)) return { error: messages[problem.code] };
  if (result.status === 409) return { error: "The application changed or is read-only. Refresh and try again." };
  if (result.status === 403 || result.status === 404) return { error: "You do not have access to this action." };
  if (result.status === 422) return { error: "Check all fields, including the phone, enrollment date and experience." };
  return { error: "The request could not be completed. Try again." };
}

export async function startApplication(): Promise<AuthState> {
  return feedback(await verificationRequest("/lawyer/applications", json("POST")), "Draft opened.");
}

export async function saveApplication(_state: AuthState, data: FormData): Promise<AuthState> {
  const app = appVersion(data);
  if (!app) return { error: "Refresh the application and try again." };
  const years = value(data, "experienceYears");
  const fields = Object.fromEntries(["fullName", "contactPhone", "city", "jurisdiction", "experienceDetails", "designation", "chamberAddress", "chamberPhone", "whatsapp"]
    .map((key) => [key, value(data, key)]).filter(([, item]) => item));
  const selections = Object.fromEntries(["practiceAreas", "languages", "consultationModes"]
    .filter((key) => data.has(`edit-${key}`)).map((key) => [key, data.getAll(key)]));
  const credential = Object.fromEntries(["council", "enrollmentNumber", "enrollmentDate", "eligibility"].map((key) => [key, value(data, key)]));
  const extras = Object.fromEntries(["highCourtDate", "supremeCourtDate", "barMembership", "ntn"]
    .map((key) => [key, value(data, key)]).filter(([, item]) => item));
  const hasCredential = Object.values(credential).some(Boolean);
  if (hasCredential && Object.values(credential).some((item) => !item)) {
    return { error: "Complete all four credential fields, or leave them blank while drafting." };
  }
  const body = { ...fields, version: app.version, ...(years ? { experienceYears: Number(years) } : {}),
    ...selections, ...(hasCredential ? { credential: { ...credential, ...extras } } : {}) };
  return feedback(await verificationRequest(`/lawyer/applications/${app.id}`, json("PATCH", body)), "Draft saved.");
}

export async function submitApplication(_state: AuthState, data: FormData): Promise<AuthState> {
  const app = appVersion(data);
  if (!app) return { error: "Refresh the application and try again." };
  return feedback(await verificationRequest(`/lawyer/applications/${app.id}/submit`, json("POST", { version: app.version, attested: data.get("attested") === "on" })), "Application submitted.");
}

export async function uploadEvidence(_state: AuthState, data: FormData): Promise<AuthState> {
  const id = value(data, "id");
  const kind = value(data, "kind");
  const file = data.get("document");
  if (!idPattern.test(id) || !Object.hasOwn(evidence, kind) || kind === "IDENTITY" || !(file instanceof File) ||
    !documentTypes.includes(file.type) || !file.size) {
    return { error: "Choose a nonempty PDF, JPEG or PNG." };
  }
  if (file.size > maxDocumentBytes) {
    return { error: "The file exceeds 20 MiB (20,971,520 bytes)." };
  }
  const result = await verificationRequest("/lawyer/documents/upload-intent",
    json("POST", { applicationId: id, kind, mime: file.type, size: file.size }));
  if (!result?.ok) return feedback(result, "");
  const { documentId } = await result.json();
  if (typeof documentId !== "string" || !idPattern.test(documentId)) return { error: "Upload could not start." };
  return feedback(await verificationRequest(`/lawyer/documents/${documentId}/content`, {
    method: "PUT", headers: { "Content-Type": file.type }, body: file,
  }), "Document uploaded.");
}

export async function claimApplication(_state: AuthState, data: FormData): Promise<AuthState> {
  const app = appVersion(data);
  if (!app) return { error: "Refresh the application and try again." };
  return feedback(await verificationRequest(`/admin/verifications/${app.id}/claim`, json("POST", { version: app.version })), "Review claimed.");
}

export async function decideApplication(_state: AuthState, data: FormData): Promise<AuthState> {
  const app = appVersion(data);
  if (!app) return { error: "Refresh the application and try again." };
  return feedback(await verificationRequest(`/admin/verifications/${app.id}/decision`, json("POST", {
    version: app.version, decision: value(data, "decision"), reason: value(data, "reason"),
  })), "Decision recorded.");
}

export async function activateProfile(): Promise<AuthState> {
  return feedback(await verificationRequest("/lawyer/profile/activate", json("POST")), "Professional access activated.");
}
