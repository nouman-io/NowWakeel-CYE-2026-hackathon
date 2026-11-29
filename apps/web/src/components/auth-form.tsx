"use client";

import { useActionState, type ReactNode } from "react";
import { AuthIcon } from "./auth-icon";
import { Button } from "./form-fields";
import { ErrorState, LoadingState } from "./shell";
import type { AuthState } from "@/lib/auth/actions";
import styles from "./auth.module.css";

export function AuthForm({ action, label, next, children }: {
  action: (state: AuthState, data: FormData) => Promise<AuthState>;
  label: string;
  next?: string | null;
  children?: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form className={styles.authForm} aria-label={label} aria-busy={pending} data-no-loading action={submit}>
      {next !== undefined && <input type="hidden" name="next" value={next ?? ""} />}
      {children}
      <Button type="submit" className={styles.submitBtn} disabled={pending}>
        {label}<AuthIcon name="arrow" className={styles.submitIcon} />
      </Button>
      {pending && <LoadingState>Working…</LoadingState>}
      {state.error && <ErrorState>{state.error}</ErrorState>}
      {state.message && <LoadingState>{state.message}</LoadingState>}
    </form>
  );
}
