"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "./form-fields";
import { ErrorState, LoadingState } from "./shell";
import type { AuthState } from "@/lib/auth/actions";

export function AuthForm({ action, label, next, children }: {
  action: (state: AuthState, data: FormData) => Promise<AuthState>;
  label: string;
  next?: string | null;
  children: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form aria-label={label} action={submit}>
      {next !== undefined && <input type="hidden" name="next" value={next ?? ""} />}
      {children}
      <Button type="submit" disabled={pending}>{label}</Button>
      {pending && <LoadingState>Working…</LoadingState>}
      {state.error && <ErrorState>{state.error}</ErrorState>}
      {state.message && <LoadingState>{state.message}</LoadingState>}
    </form>
  );
}
