"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { AuthIcon } from "@/components/auth-icon";
import type { AuthState } from "@/lib/auth/actions";
import { saveApplication, uploadEvidence } from "@/lib/verification/actions";

export function DraftForm({ children, next }: { children: ReactNode; next: string }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<AuthState>({});
  const [pending, startTransition] = useTransition();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(async () => {
      try {
        const result = await saveApplication({}, data);
        setFeedback(result);
        if (!result.error && data.get("intent") === "continue") router.push(next);
        if (!result.error && data.get("intent") === "exit") router.push("/lawyer/verification");
      } catch {
        setFeedback({ error: "The draft could not be saved. Try again." });
      }
    });
  }
  return <form method="post" className="dossier-form" onSubmit={submit} aria-label="Application section">
    <fieldset className="dossier-fields" disabled={pending}>{children}</fieldset>
    {feedback.error && <p className="dossier-error" role="alert">{feedback.error}</p>}
    <p role="status">{pending ? "Saving your draft…" : feedback.message}</p>
    <div className="dossier-actions">
      <button type="submit" name="intent" value="continue" disabled={pending}>Save and continue <AuthIcon name="arrow" /></button>
      <button type="submit" name="intent" value="exit" disabled={pending}>Save and exit</button>
    </div>
  </form>;
}

export function PracticePicker({ options, initial }: { options: string[]; initial: string[] }) {
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState(initial);
  const search = useId();
  const visible = options.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return <fieldset className="dossier-wide">
    <legend>Practice areas</legend>
    <p id={search + "-limit"} aria-live="polite">{selection.length} of 10 selected</p>
    <input type="hidden" name="edit-practiceAreas" />
    {selection.map((name) => <input key={name} type="hidden" name="practiceAreas" value={name} />)}
    {!!selection.length && <ul className="dossier-chips">{selection.map((name) => <li key={name}>
      <button type="button" aria-label={`Remove ${name}`} onClick={() => setSelection(selection.filter((item) => item !== name))}>{name} <span aria-hidden="true">×</span></button>
    </li>)}</ul>}
    <label htmlFor={search}>Find a practice area</label>
    <input id={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-describedby={search + "-limit"} />
    <div className="dossier-choices">{visible.map((name) => {
      const selected = selection.includes(name);
      return <label key={name}><input type="checkbox" checked={selected} disabled={!selected && selection.length >= 10}
        onChange={() => setSelection(selected ? selection.filter((item) => item !== name) : [...selection, name])} />{name}</label>;
    })}</div>
    {!visible.length && <p>No practice areas match your search.</p>}
  </fieldset>;
}

export function EvidenceUpload({ applicationId, kind, label, portrait, uploaded }: {
  applicationId: string; kind: string; label: string; portrait: boolean; uploaded: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<AuthState>({});
  const [pending, startTransition] = useTransition();
  const id = useId();
  const types = portrait ? ["image/jpeg", "image/png"] : ["application/pdf", "image/jpeg", "image/png"];
  const limit = portrait ? 5 : 20;
  function select(candidate?: File) {
    if (!candidate) return;
    if (!types.includes(candidate.type) || !candidate.size || candidate.size > limit * 1024 * 1024) {
      setFile(null);
      setFeedback({ error: `Choose a nonempty ${portrait ? "JPEG or PNG" : "PDF, JPEG or PNG"} up to ${limit} MiB.` });
      return;
    }
    setFile(candidate);
    setFeedback({});
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || pending) return;
    const data = new FormData();
    data.set("id", applicationId);
    data.set("kind", kind);
    data.set("document", file);
    startTransition(async () => {
      try {
        const result = await uploadEvidence({}, data);
        setFeedback(result);
        if (!result.error) setFile(null);
      } catch {
        setFeedback({ error: "Upload failed. Try again." });
      }
    });
  }
  return <form method="post" onSubmit={submit} aria-label={`Upload ${label}`}>
    <div className="dossier-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
      event.preventDefault();
      if (!pending) select(event.dataTransfer.files[0]);
    }}>
      <input ref={input} type="file" hidden aria-label={`Choose file for ${label}`} accept={types.join(",")} disabled={pending} onChange={(event) => {
        select(event.currentTarget.files?.[0]);
        event.currentTarget.value = "";
      }} />
      <button type="button" disabled={pending} onClick={() => input.current?.click()}>{file || uploaded ? "Choose replacement" : "Browse files"}</button>
      <span>{file ? file.name : "or drop one file here"}</span>
      {file && <button type="button" disabled={pending} onClick={() => { setFile(null); setFeedback({}); }}>Clear selection</button>}
    </div>
    {feedback.error && <p className="dossier-error" role="alert">{feedback.error}</p>}
    <p id={id} role="status">{pending ? "Uploading securely…" : feedback.message}</p>
    {file && <button type="submit" disabled={pending} aria-describedby={id}>{uploaded ? "Replace file" : "Upload file"}</button>}
  </form>;
}
