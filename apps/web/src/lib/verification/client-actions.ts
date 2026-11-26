"use server";

import { revalidatePath } from "next/cache";
import type { AuthState } from "@/lib/auth/actions";
import { uuid } from "@/lib/catalog/api";
import { verificationRequest } from "./api";

export async function decideClientVerification(_state: AuthState, form: FormData): Promise<AuthState> {
  const id = form.get("id");
  if (typeof id !== "string" || !uuid.test(id)) return { error: "Invalid application reference." };
  const response = await verificationRequest(`/admin/client-verifications/${id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      decision: form.get("decision"), reason: form.get("reason"), version: Number(form.get("version")),
    }),
  });
  if (!response?.ok) return { error: "Decision could not be saved. Reload the application and check the review fields." };
  revalidatePath("/admin/client-verifications");
  revalidatePath(`/admin/client-verifications/${id}`);
  return { message: "Client verification decision recorded." };
}
