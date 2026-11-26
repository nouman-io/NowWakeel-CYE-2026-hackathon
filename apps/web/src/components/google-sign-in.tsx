"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInWithGoogle, type AuthState } from "@/lib/auth/actions";
import { ErrorState } from "./shell";
import authStyles from "./auth.module.css";
import styles from "./google-sign-in.module.css";

export function GoogleSignIn({ next, professional = false }: { next?: string | null; professional?: boolean }) {
  const [state, submit, pending] = useActionState(signInWithGoogle, {} as AuthState);
  return (
    <form action={submit} className={styles.form}>
      <input type="hidden" name="next" value={next ?? ""} />
      {professional && (
        <ProfessionalTerms />
      )}
      <button type="submit" disabled={pending} className={styles.button}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
          <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.7 6.1-14.8Z" />
          <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.7l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z" />
          <path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18l6.8-5.2Z" />
          <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.2A12 12 0 0 1 24 11.8Z" />
        </svg>
        {pending ? "Connecting to Google…" : "Continue with Google"}
      </button>
      {state.error && <ErrorState>{state.error}</ErrorState>}
    </form>
  );
}

export function ProfessionalTerms() {
  return (
    <label className={authStyles.terms}>
      <input type="checkbox" name="professionalTerms" required />
      <span>I accept the WakeelNow <Link href="/legal/terms">terms</Link> and understand that professional access requires manual approval.</span>
    </label>
  );
}
