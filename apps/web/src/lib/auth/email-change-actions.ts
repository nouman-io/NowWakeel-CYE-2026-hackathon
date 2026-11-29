"use server";

import { revalidatePath } from "next/cache";
import type { AuthState } from "./actions";
import { emailChangeAccess } from "./email-change-access";

function refreshSettings() {
  revalidatePath("/client/settings");
  revalidatePath("/lawyer/settings");
}

export async function requestEmailChange(_state: AuthState, form: FormData): Promise<AuthState> {
  const access = await emailChangeAccess(true);
  if (!access) return { error: "Email change is unavailable for this account." };
  const value = form.get("email");
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email === access.email.toLowerCase()) {
    return { error: "Enter a valid email address different from your current address." };
  }
  const { error } = await access.auth.auth.updateUser({ email });
  if (error) return { error: error.status === 429 ? "Wait before requesting another code." : "Email change could not be requested. Try again later." };
  refreshSettings();
  return { message: "Check both inboxes and enter each verification code separately." };
}

export async function confirmEmailChange(_state: AuthState, form: FormData): Promise<AuthState> {
  const access = await emailChangeAccess(true);
  if (!access?.user.new_email) return { error: "Request an email change first." };
  const inbox = form.get("inbox");
  const value = form.get("code");
  const token = typeof value === "string" ? value.trim() : "";
  if ((inbox !== "current" && inbox !== "new") || !/^\d{6,10}$/.test(token)) {
    return { error: "Choose the inbox and enter its verification code." };
  }
  const email = inbox === "current" ? access.email : access.user.new_email;
  const { data, error } = await access.auth.auth.verifyOtp({ type: "email_change", email, token });
  if (error) return { error: error.status === 429 ? "Wait before trying again." : "The code is invalid or expired. Check the selected inbox." };
  if (data.user?.id === access.user.id && data.user.email === access.user.new_email) {
    refreshSettings();
    return { message: "Your sign-in email has been updated." };
  }
  return { message: "Code confirmed. Enter the code from the other inbox to finish." };
}
