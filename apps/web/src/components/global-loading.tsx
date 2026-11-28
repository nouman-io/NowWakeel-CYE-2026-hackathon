"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SAFETY_TIMEOUT_MS = 10000;
const SUBMIT_TIMEOUT_MS = 6000;
const SHOW_DELAY_MS = 220;

function RouteChangeWatcher({ onRouteChange }: { onRouteChange: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";

  useEffect(() => {
    onRouteChange();
  }, [pathname, searchKey, onRouteChange]);

  return null;
}

export function GlobalLoadingIndicator() {
  const [active, setActive] = useState(false);
  const [label, setLabel] = useState("Loading…");
  const timerRef = useRef<number | null>(null);
  const showTimerRef = useRef<number | null>(null);
  const activeElementRef = useRef<HTMLElement | null>(null);

  const stopLoading = useCallback(() => {
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (activeElementRef.current) {
      activeElementRef.current.removeAttribute("data-loading");
      activeElementRef.current = null;
    }
    setActive(false);
  }, []);

  const startLoading = useCallback(
    (nextLabel: string, target?: HTMLElement | null, timeoutMs = SAFETY_TIMEOUT_MS) => {
      stopLoading();
      showTimerRef.current = window.setTimeout(() => {
        showTimerRef.current = null;
        if (target?.isConnected) {
          target.setAttribute("data-loading", "true");
          activeElementRef.current = target;
        }
        setLabel(nextLabel);
        setActive(true);
      }, SHOW_DELAY_MS);
      timerRef.current = window.setTimeout(() => {
        stopLoading();
      }, timeoutMs);
    },
    [stopLoading],
  );

  useEffect(() => {
    function handleSubmit(event: SubmitEvent) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const submitter = event.submitter instanceof HTMLElement ? event.submitter : null;
      if (submitter?.hasAttribute("data-no-loading")) return;
      startLoading("Working…", submitter, SUBMIT_TIMEOUT_MS);
    }

    function handlePageShow() {
      stopLoading();
    }

    document.addEventListener("submit", handleSubmit, true);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      document.removeEventListener("submit", handleSubmit, true);
      window.removeEventListener("pageshow", handlePageShow);
      stopLoading();
    };
  }, [startLoading, stopLoading]);

  return (
    <>
      <Suspense fallback={null}>
        <RouteChangeWatcher onRouteChange={stopLoading} />
      </Suspense>
      <div
        className="global-progress-bar"
        data-active={active ? "true" : "false"}
        aria-hidden="true"
      />
      {active && (
        <div className="global-loading-overlay" role="status" aria-live="polite">
          <div className="global-loading-pill">
            <span className="wakeel-loader-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#F5C518" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                <path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
              </svg>
            </span>
            <span className="wakeel-loader-copy">
              <span className="wakeel-loader-brand">WakeelNow</span>
              <span className="wakeel-loader-text">{label}</span>
            </span>
          </div>
        </div>
      )}
    </>
  );
}
