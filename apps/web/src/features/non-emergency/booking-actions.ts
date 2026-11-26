"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { AuthState } from "@/lib/auth/actions";
import { catalogRequest, uuid } from "@/lib/catalog/api";
import { prefix, type Booking } from "./booking";

function value(form: FormData, key: string) {
  const input = form.get(key);
  return typeof input === "string" ? input : "";
}

function selection(form: FormData) {
  const [windowId, startsAt, mode] = value(form,"slot").split("|");
  return { windowId, startsAt, mode };
}

async function failure(response: Response | null): Promise<AuthState> {
  const problem = await response?.json().catch(() => null);
  const notices: Record<string,string> = {
    BOOKING_QUOTE_CHANGED: "The brief or published quote changed. Cancel this draft and review the current service.",
    APPOINTMENT_SLOT_TAKEN: "This appointment is no longer available. Choose another time.",
    INVALID_APPOINTMENT_SLOT: "Choose a current appointment slot.",
    OPEN_BOOKING_EXISTS: "This brief already has an open booking. See your booking history.",
    BOOKING_SERVICE_INELIGIBLE: "This service is no longer eligible for the selected lawyer and brief.",
    CONFIRMED_BRIEF_REQUIRED: "Confirm your case brief before choosing an appointment.",
    BOOKING_VERSION_CONFLICT: "The booking changed. Refresh before retrying.",
    INVALID_BOOKING_TRANSITION: "This action is unavailable in the current booking state.",
  };
  if (problem?.code && Object.hasOwn(notices,problem.code)) return { error: notices[problem.code] };
  if (response?.status === 401) return { error: "Sign in again to continue." };
  if (response?.status === 403 || response?.status === 404) return { error: "This booking action is unavailable to your account." };
  if (response?.status === 422) return { error: "Check the required fields and selected appointment." };
  return { error: "The booking action could not be completed. Try again." };
}

export async function draftBooking(_state: AuthState, form: FormData): Promise<AuthState> {
  const idempotencyKey = value(form,"key");
  const intakeId = value(form,"intakeId");
  const lawyerId = value(form,"lawyerId");
  const serviceId = value(form,"serviceId");
  const slot = selection(form);
  if (![idempotencyKey,intakeId,lawyerId,serviceId,slot.windowId].every(id => typeof id === "string" && uuid.test(id))) {
    return { error: "Choose a lawyer, service and current appointment for your confirmed brief." };
  }
  const response = await catalogRequest(`${prefix}/requests`, {
    authenticated:true, method:"POST", idempotencyKey, body:{intakeId,lawyerId,serviceId,...slot},
  });
  if (!response?.ok) return failure(response);
  const row = await response.json() as Booking;
  redirect(`/client/non-emergency/review?id=${row.id}`);
}

export async function bookingAction(_state: AuthState, form: FormData): Promise<AuthState> {
  const id = value(form,"id");
  const idempotencyKey = value(form,"key");
  const action = value(form,"operation");
  const version = Number(value(form,"version"));
  if (![id,idempotencyKey].every(key=>uuid.test(key)) || !Number.isSafeInteger(version) ||
    !["submit","accept","decline","reschedule","reschedule-response","cancel","complete"].includes(action)) {
    return { error: "Refresh the booking and try again." };
  }
  const details = action === "submit" ? { feeVersionId:value(form,"feeVersionId"),
    termsVersion:"planned-development-1",agreed:value(form,"agreed")==="yes" }
    : action === "reschedule" ? selection(form)
    : action === "reschedule-response" ? { accept:value(form,"accept")==="yes" }
    : action === "cancel" ? {reason:value(form,"reason")} : {};
  const response = await catalogRequest(`${prefix}/requests/${id}/${action}`, {
    authenticated:true,method:"POST",idempotencyKey,body:{version,...details},
  });
  if (!response?.ok) return failure(response);
  const row = await response.json() as Booking;
  const next = row.viewer === "lawyer" ? `/lawyer/requests/${id}` : `/client/non-emergency/requests/${id}`;
  revalidatePath(next);
  revalidatePath("/client/bookings");
  revalidatePath("/lawyer/requests");
  redirect(next);
}
