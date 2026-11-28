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
        <div className="global-loading-overlay" role="status" aria-live="polite" aria-label={label}>
          <span className="wakeel-logo-loader" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="60" height="60" fill="none">
              <circle cx="32" cy="32" r="28" stroke="#e2e8f0" strokeWidth="2.5" />
              <circle className="wakeel-loader-ring" cx="32" cy="32" r="28" stroke="#F5C518" strokeWidth="2.75" strokeLinecap="round" strokeDasharray="64 120" />
              <g className="wakeel-loader-scales" stroke="#111827" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M32 18v26" />
                <path d="M24 44h16" />
                <path d="M19 24c2.8 0 7-1.4 13-3 6 1.6 10.2 3 13 3" />
                <path d="m17 36 3.5-10 3.5 10c-1 .75-2.2 1.15-3.5 1.15s-2.5-.4-3.5-1.15Z" fill="#F5C518" fillOpacity="0.22" />
                <path d="m40 36 3.5-10 3.5 10c-1 .75-2.2 1.15-3.5 1.15s-2.5-.4-3.5-1.15Z" fill="#F5C518" fillOpacity="0.22" />
              </g>
            </svg>
          </span>
        </div>
      )}
    </>
  );
}
