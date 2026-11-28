"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import styles from "./urgent-walkthrough.module.css";

export function UrgentWalkthrough() {
  const title = useId();
  const play = useRef<HTMLButtonElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return <section className={styles.walkthrough} aria-label="Urgent legal help walkthrough">
    <button ref={play} hidden={playing} className={styles.poster} type="button" data-no-loading
      aria-controls={title} aria-expanded={playing} onClick={() => {
        setPlaying(true);
        controls.current?.focus();
      }}>
      <Image src="/walkthrough/urgent-poster.webp" alt="" fill sizes="(max-width: 650px) 90vw, 570px" unoptimized />
      <span className={styles.caption}><span className={styles.playIcon} aria-hidden="true">▶</span>
        <span>Watch how urgent help works <small>3D walkthrough</small></span>
      </span>
    </button>
    <div ref={controls} id={title} className={styles.player} tabIndex={-1}>
      {playing && <iframe key={attempt} className={styles.frame} src="/walkthrough/urgent.html"
        title="3D demo of requesting urgent legal help" sandbox="allow-scripts" referrerPolicy="no-referrer" tabIndex={-1} />}
      {playing && <div className={styles.controls}>
        <button type="button" data-no-loading onClick={() => setAttempt(value => value + 1)}>Replay walkthrough</button>
        <button type="button" data-no-loading onClick={() => {
          setPlaying(false);
          requestAnimationFrame(() => play.current?.focus());
        }}>Stop walkthrough</button>
      </div>}
    </div>
    <p className={styles.note}>Illustrative demo. Advocates, fees and locations shown are examples.</p>
  </section>;
}
