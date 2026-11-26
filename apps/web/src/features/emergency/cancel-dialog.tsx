"use client";

import { useId, useRef, type ReactNode } from "react";

export function CancelUrgentDialog({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return <>
    <button type="button" onClick={() => dialog.current?.showModal()}>Cancel urgent request</button>
    <dialog ref={dialog} aria-labelledby={title} className="emergency-dialog">
      <h2 id={title}>Cancel this urgent request?</h2>
      <p>Confirm if you want to end this request.</p>
      <div className="emergency-actions">
        <button type="button" autoFocus onClick={() => dialog.current?.close()}>Keep request active</button>
        {children}
      </div>
    </dialog>
  </>;
}
