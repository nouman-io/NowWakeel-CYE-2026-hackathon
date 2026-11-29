"use client";

import { useCallback, useEffect, useRef } from "react";
import styles from "./walkthrough.module.css";

export function ScrollScene() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  const sync = useCallback(() => {
    if (!track.current || !stage.current || !frame.current?.contentWindow) return;
    const stickyTop = parseFloat(getComputedStyle(stage.current).top) || 0;
    const distance = Math.max(1, track.current.offsetHeight - stage.current.offsetHeight);
    const progress = Math.max(0, Math.min(1, (stickyTop - track.current.getBoundingClientRect().top) / distance));
    // The sandbox has an opaque origin. This isolated window receives only scroll progress.
    frame.current.contentWindow.postMessage({ type: "wakeelnow:walkthrough-scroll", progress }, "*");
  }, []);

  useEffect(() => {
    let scheduled = 0;
    const queue = () => {
      if (scheduled) return;
      scheduled = requestAnimationFrame(() => { scheduled = 0; sync(); });
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    queue();
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      cancelAnimationFrame(scheduled);
    };
  }, [sync]);

  return <div ref={track} className={styles.track}>
    <div ref={stage} className={styles.stage}>
      <iframe ref={frame} onLoad={sync} className={styles.frame} src="/walkthrough/urgent.html"
        title="Scroll-controlled 3D urgent legal help demo" sandbox="allow-scripts" referrerPolicy="no-referrer" tabIndex={-1} />
    </div>
  </div>;
}
