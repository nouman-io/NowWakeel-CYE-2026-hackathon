"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AuthState } from "@/lib/auth/actions";
import { catalogRequest, uuid } from "./api";
import type { Intake } from "./api";

function value(data: FormData, name: string) {
  const field = data.get(name);
  return typeof field === "string" ? field.trim() : "";
}

async function failure(response: Response | null): Promise<AuthState> {
  const problem = await response?.json().catch(() => null);
  const messages: Record<string, string> = {
    LAWYER_NOT_ELIGIBLE: "Approved, active professional access is required.",
    AREA_OUTSIDE_APPROVED_SCOPE: "Choose a practice area in your approved application.",
    AVAILABILITY_OVERLAP: "This window overlaps your existing planned availability.",
    AVAILABILITY_OUTSIDE_SCHEDULING_HORIZON: "Choose a future window within the next year.",
  };
  if (problem?.code && Object.hasOwn(messages, problem.code)) return { error: messages[problem.code] };
  if (response?.status === 409) return { error: "The record changed. Reload and try again." };
  if (response?.status === 422) return { error: "Check the selected area, fields and allowed ranges." };
  if (response?.status === 401) return { error: "Sign in again to continue." };
  return { error: "The request could not be completed." };
}

export async function saveService(_state: AuthState, data: FormData): Promise<AuthState> {
  const id = value(data, "id");
  const price = value(data, "fee");
  if ((id && !uuid.test(id)) || !/^\d{1,7}(?:\.\d{1,2})?$/.test(price)) return { error: "Enter a valid PKR fee." };
  const [rupees, fraction = ""] = price.split(".");
  const amountMinor = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
  const body = {
    name: value(data, "name"), scope: value(data, "scope"), areaSlug: value(data, "areaSlug"),
    coverage: value(data, "coverage").split(",").map((item) => item.trim()).filter(Boolean),
    modes: data.getAll("modes"), durationMinutes: Number(value(data, "duration")), amountMinor,
    published: value(data, "published") === "yes",
    ...(id ? { version: Number(value(data, "version")) } : {}),
  };
  const response = await catalogRequest(id ? `/lawyer/services/${id}` : "/lawyer/services",
    { authenticated: true, method: id ? "PATCH" : "POST", body });
  if (!response?.ok) return failure(response);
  revalidatePath("/lawyer/services");
  return { message: "Service saved." };
}

export async function saveWindow(_state: AuthState, data: FormData): Promise<AuthState> {
  const id = value(data, "id");
  const start = value(data, "start");
  const end = value(data, "end");
  if ((id && !uuid.test(id)) || !start || !end) return { error: "Enter a valid start and end time." };
  const body = { mode: value(data, "mode"), startsAt: `${start}+05:00`, endsAt: `${end}+05:00`,
    ...(id ? { version: Number(value(data, "version")), active: value(data, "active") === "yes" } : {}) };
  const response = await catalogRequest(id ? `/non-emergency/availability/${id}` : "/non-emergency/availability",
    { authenticated: true, method: id ? "PATCH" : "POST", body });
  if (!response?.ok) return failure(response);
  revalidatePath("/lawyer/calendar");
  return { message: "Availability saved." };
}

export async function startIntake(_state: AuthState, data: FormData): Promise<AuthState> {
  const response = await catalogRequest("/intakes", {
    authenticated: true, method: "POST", body: { areaSlug: value(data, "areaSlug") },
  });
  if (!response?.ok) return failure(response);
  const intake = await response.json() as Intake;
  redirect(`/client/non-emergency/intake?id=${intake.id}`);
}

export async function saveBrief(_state: AuthState, data: FormData): Promise<AuthState> {
  const id = value(data, "id");
  if (!uuid.test(id)) return { error: "This intake reference is invalid." };
  const confirmed = value(data, "confirm") === "yes";
  const response = await catalogRequest(`/intakes/${id}/brief`, { authenticated: true, method: "PATCH",
    body: { areaSlug: value(data,"areaSlug"), summary: value(data,"summary"), confirmed,
      version: Number(value(data,"version")) } });
  if (!response?.ok) return failure(response);
  if (confirmed) redirect(`/client/non-emergency/lawyers?intakeId=${id}`);
  revalidatePath("/client/non-emergency/intake");
  return { message: "Brief saved." };
}
