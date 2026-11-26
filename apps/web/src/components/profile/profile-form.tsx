"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { completeProfile, type AuthState } from "@/lib/auth/actions";
import { WorkspaceIcon } from "../workspace/icons";
import { useProfileReady } from "./use-profile-ready";
import styles from "./profile.module.css";

export function EditProfile({ children }: { children: ReactNode }) {
  const router = useRouter();
  const ready = useProfileReady();
  const [revision, setRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState<AuthState>({});
  const [pending, startTransition] = useTransition();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !dirty) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        const response = await completeProfile({}, data);
        setResult(response);
        if (!response.error) {
          setDirty(false);
          router.refresh();
        }
      } catch {
        setResult({ error: "Profile could not be saved. Try again." });
      }
    });
  }

  return (
    <form onSubmit={save} onChange={() => { setDirty(true); setResult({}); }} aria-label="Edit profile">
      <input type="hidden" name="editing" value="1" />
      <fieldset disabled={!ready || pending} className={styles.editFields}><div key={revision}>{children}</div></fieldset>
      <div className={styles.formActions}>
        <span role={result.error ? "alert" : "status"}>{pending ? "Saving…" : result.error || result.message || (dirty ? "Unsaved changes" : "No unsaved changes")}</span>
        <div>
          <button data-no-loading type="button" disabled={!dirty || pending} onClick={() => { setRevision(revision + 1); setDirty(false); setResult({}); }}>Discard</button>
          <button data-no-loading className={styles.save} type="submit" disabled={!dirty || pending}>Save changes <WorkspaceIcon name="arrow" /></button>
        </div>
      </div>
    </form>
  );
}
