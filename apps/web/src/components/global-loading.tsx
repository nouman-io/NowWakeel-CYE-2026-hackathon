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
            <svg viewBox="0 0 64 64" width="72" height="72" fill="none" data-wakeel-svg="">
              <circle cx="32" cy="32" r="29" stroke="rgba(17, 24, 39, 0.16)" strokeWidth="2.5" />
              <circle className="wakeel-loader-ring" cx="32" cy="32" r="29" stroke="#F5C518" strokeWidth="3" strokeLinecap="round" strokeDasharray="68 130" />
              <circle cx="32" cy="32" r="23.5" fill="#111827" stroke="rgba(245, 197, 24, 0.45)" strokeWidth="1.2" />
              <g className="wakeel-loader-scales" stroke="#F5C518" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M32 20v22" />
                <path d="M25.5 42h13" />
                <path d="M21 25.5c2.5 0 6-1.2 11-2.5 5 1.3 8.5 2.5 11 2.5" />
                <path d="m19.5 35.5 3-8.5 3 8.5c-.85.65-1.9 1-3 1s-2.15-.35-3-1Z" fill="#F5C518" fillOpacity="0.22" />
                <path d="m38.5 35.5 3-8.5 3 8.5c-.85.65-1.9 1-3 1s-2.15-.35-3-1Z" fill="#F5C518" fillOpacity="0.22" />
              </g>
            </svg>
          </span>
        </div>
      )}
    </>
  );
}
