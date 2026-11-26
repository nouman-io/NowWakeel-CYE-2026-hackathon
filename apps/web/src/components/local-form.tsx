"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "./form-fields";

export function LocalForm({ children, label }: { children: ReactNode; label: string }) {
  const [checked, setChecked] = useState(false);
  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChecked(true);
  }

  return (
    <form aria-label={label} onSubmit={check} onChange={() => setChecked(false)}>
      <p>Use sample information. This form checks fields locally and sends nothing.</p>
      {children}
      <Button type="submit">Check fields</Button>
      {checked && <p role="status">Fields checked locally.</p>}
    </form>
  );
}
