"use client";

import { useEffect, useState } from "react";
import styles from "./home.module.css";

const phrases = [
  "Who You Know.",
  "Your Relatives.",
  "Random Referrals.",
  "Unanswered Calls.",
  "Someone's Connections.",
];

export function HeroHeadline() {
  const [text, setText] = useState(phrases[0]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let index = 0;
    let length = phrases[0].length;
    let deleting = true;

    function tick() {
      const phrase = phrases[index];
      length += deleting ? -1 : 1;
      setText(phrase.slice(0, length));

      if (deleting && length === 0) {
        index = (index + 1) % phrases.length;
        deleting = false;
        timer = window.setTimeout(tick, 65);
      } else if (!deleting && length === phrase.length) {
        deleting = true;
        timer = window.setTimeout(tick, 1500);
      } else {
        timer = window.setTimeout(tick, deleting ? 30 : 65);
      }
    }

    function syncMotion() {
      window.clearTimeout(timer);
      index = 0;
      length = phrases[0].length;
      deleting = true;
      setText(phrases[0]);
      if (!motion.matches) timer = window.setTimeout(tick, 1500);
    }

    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => {
      window.clearTimeout(timer);
      motion.removeEventListener("change", syncMotion);
    };
  }, []);

  return <h1 aria-label="Legal Help Shouldn't Depend on Who You Know.">
    Legal Help Shouldn&apos;t Depend on
    <em className={styles.heroPhrase} aria-hidden="true">
      {phrases.map(phrase => <span key={phrase} className={styles.phraseMeasure}>{phrase}<i /></span>)}
      <span>{text}<i className={styles.heroCursor} /></span>
    </em>
  </h1>;
}
