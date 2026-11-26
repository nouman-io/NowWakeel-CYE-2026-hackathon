"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SAFETY_TIMEOUT_MS = 10000;
const SUBMIT_TIMEOUT_MS = 6000;
const ACTION_TIMEOUT_MS = 2500;
const CLICK_PULSE_MS = 450;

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
  const activeElementRef = useRef<HTMLElement | null>(null);

  const stopLoading = useCallback(() => {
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
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (activeElementRef.current && activeElementRef.current !== target) {
        activeElementRef.current.removeAttribute("data-loading");
      }
      if (target) {
        target.setAttribute("data-loading", "true");
        activeElementRef.current = target;
      }
      setLabel(nextLabel);
      setActive(true);
      timerRef.current = window.setTimeout(() => {
        stopLoading();
      }, timeoutMs);
    },
    [stopLoading],
  );

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a[href]");
      if (anchor instanceof HTMLAnchorElement) {
        if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
        const rawHref = anchor.getAttribute("href") ?? "";
        if (
          !rawHref ||
          rawHref.startsWith("#") ||
          rawHref.startsWith("mailto:") ||
          rawHref.startsWith("tel:") ||
          rawHref.startsWith("javascript:")
        ) {
          return;
        }
        try {
          const url = new URL(anchor.href, window.location.href);
          if (url.origin !== window.location.origin) return;
          const nextRoute = `${url.pathname}${url.search}`;
          const currentRoute = `${window.location.pathname}${window.location.search}`;
          if (nextRoute === currentRoute) return;
          startLoading("Loading…", anchor);
        } catch {
          // Ignore malformed URLs
        }
        return;
      }

      const button = target.closest("button");
      if (button instanceof HTMLButtonElement && !button.disabled) {
        button.setAttribute("data-click-pulse", "true");
        window.setTimeout(() => {
          button.removeAttribute("data-click-pulse");
        }, CLICK_PULSE_MS);

        const isLocalUiToggle =
          button.type === "submit" ||
          button.hasAttribute("data-no-loading") ||
          button.getAttribute("role") === "tab" ||
          button.hasAttribute("aria-expanded") ||
          button.classList.contains("cmd-trigger") ||
          button.classList.contains("wakeel-back-top") ||
          Boolean(button.closest("[role='dialog']"));

        if (!isLocalUiToggle) {
          startLoading("Working…", button, ACTION_TIMEOUT_MS);
        }
      }
    }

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

    // Use capture phase so Next.js <Link> preventDefault() does not hide navigation clicks
    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit, true);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      document.removeEventListener("click", handleClick, true);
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
            <span className="loading-spinner" aria-hidden="true" />
            <span>{label}</span>
          </div>
        </div>
      )}
    </>
  );
}
