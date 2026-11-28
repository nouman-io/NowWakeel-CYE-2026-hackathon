"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import styles from "./urgent-walkthrough.module.css";

export function UrgentWalkthrough() {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();
  const [playing, setPlaying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return <div className={styles.preview}>
    <button className={styles.poster} type="button" aria-haspopup="dialog" data-no-loading onClick={() => {
      dialog.current?.showModal();
      setPlaying(true);
    }}>
      <Image src="/walkthrough/urgent-poster.webp" alt="" fill sizes="(max-width: 650px) 90vw, 570px" unoptimized />
      <span className={styles.caption}><span className={styles.playIcon} aria-hidden="true">▶</span>
        <span>Watch how urgent help works <small>3D walkthrough</small></span>
      </span>
    </button>
    <dialog className={styles.dialog} ref={dialog} aria-labelledby={title} aria-describedby={description} onClose={() => setPlaying(false)}>
      <div className={styles.header}>
        <h2 id={title}>Urgent legal help walkthrough</h2>
        <button type="button" autoFocus data-no-loading onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <p id={description}>Illustrative demo. The advocates, fees and locations shown are examples.</p>
      {playing && <iframe key={attempt} className={styles.frame} src="/walkthrough/urgent.html"
        title="3D demo of requesting urgent legal help" sandbox="allow-scripts" referrerPolicy="no-referrer" tabIndex={-1} />}
      <div className={styles.replay}>
        <button type="button" data-no-loading onClick={() => setAttempt(value => value + 1)}>Replay walkthrough</button>
      </div>
    </dialog>
  </div>;
}
