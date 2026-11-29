"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { WorkspaceIcon } from "../workspace/icons";
import { useProfileReady } from "./use-profile-ready";
import styles from "./profile.module.css";

const pictureUrl = "/api/profile-picture";
const formats = new Set(["image/jpeg", "image/png", "image/webp"]);

export function AccountPicture({ size = 66 }: { size?: number }) {
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    function refresh() {
      setLoaded(false);
      setVersion(previous => previous + 1);
    }
    window.addEventListener("wakeel:profile-picture", refresh);
    return () => window.removeEventListener("wakeel:profile-picture", refresh);
  }, []);

  return (
    <span className={styles.avatar} style={{ width: size, height: size }}>
      <WorkspaceIcon name="user" />
      <Image key={version} src={`${pictureUrl}?v=${version}`} alt="" width={size} height={size} unoptimized
        className={loaded ? styles.loaded : undefined} onLoad={() => setLoaded(true)} />
    </span>
  );
}

export function ProfilePicture() {
  const ready = useProfileReady();
  const [hasPicture, setHasPicture] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const revision = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const initial = revision.current;
    void fetch(pictureUrl, { signal: controller.signal }).then(response => {
      if (revision.current === initial && !controller.signal.aborted) setHasPicture(response.status === 200);
      return response.body?.cancel();
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  async function change(method: "PUT" | "DELETE") {
    if (busy || (method === "PUT" && !file)) return;
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch(pictureUrl, {
        method,
        ...(method === "PUT" && file ? { body: file, headers: { "Content-Type": file.type } } : {}),
      });
      if (!response.ok) {
        const detail = response.status === 413 ? "Choose an image up to 5 MB."
          : response.status === 415 || response.status === 422 ? "Choose a valid JPEG, PNG, or WebP image."
            : response.status === 401 ? "Sign in again to update your picture." : "Picture update failed. Please try again.";
        throw new Error(detail);
      }
      revision.current += 1;
      setHasPicture(method === "PUT");
      setMessage(method === "PUT" ? "Profile picture saved." : "Profile picture removed.");
      setFile(null);
      if (input.current) input.current.value = "";
      window.dispatchEvent(new Event("wakeel:profile-picture"));
    } catch (problem) {
      setError(true);
      setMessage(problem instanceof Error ? problem.message : "Picture update failed.");
    } finally {
      setBusy(false);
    }
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void change("PUT");
  }

  return (
    <div className={styles.pictureControls}>
      <form onSubmit={upload} className={styles.pictureForm} aria-label="Change profile picture">
        <strong>Profile picture</strong>
        <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={!ready || busy}
          onChange={event => {
            const selected = event.target.files?.[0] ?? null;
            const invalid = selected && (!formats.has(selected.type) || selected.size === 0 || selected.size > 5 * 1024 * 1024);
            setFile(invalid ? null : selected);
            setError(Boolean(invalid));
            setMessage(invalid ? "Choose a JPEG, PNG, or WebP image up to 5 MB." : "");
            if (invalid) event.target.value = "";
          }} />
        <div className={styles.picturePicker}>
          <button type="button" data-no-loading disabled={!ready || busy}
            aria-label="Choose a profile picture" onClick={() => input.current?.click()}>Choose image</button>
          <span aria-live="polite">{file?.name ?? "No image selected"}</span>
        </div>
        <div className={styles.pictureActions}>
          <button data-no-loading type="submit" disabled={busy || !file}>Upload picture</button>
          {hasPicture && <button data-no-loading type="button" disabled={busy} onClick={() => void change("DELETE")}>Remove picture</button>}
        </div>
        <p role={error ? "alert" : "status"}>{busy ? "Updating picture…" : message || "JPEG, PNG or WebP · Up to 5 MB"}</p>
      </form>
    </div>
  );
}
