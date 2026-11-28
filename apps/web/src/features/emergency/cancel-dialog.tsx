"use client";

import { useId, useRef, type ReactNode } from "react";
import styles from "./request-controls.module.css";

export function CancelUrgentDialog({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();
  return <>
    <button className={styles.cancelTrigger} type="button" data-no-loading onClick={() => dialog.current?.showModal()}>Cancel urgent request</button>
    <dialog ref={dialog} aria-labelledby={title} aria-describedby={description} className="emergency-dialog">
      <h2 id={title}>Cancel this urgent request?</h2>
      <p id={description}>Confirm if you want to end this request.</p>
      <div className={styles.dialogActions}>
        <button className={styles.keepRequest} type="button" data-no-loading autoFocus onClick={() => dialog.current?.close()}>Keep request active</button>
        {children}
      </div>
    </dialog>
  </>;
}
