// Wait for the previous search to finish before scheduling another one.
export function startSearchPolling(search: (signal: AbortSignal) => Promise<void>, {
  intervalMs = 5000,
  debounceMs = 250,
  target = window,
  canSearch = () => document.visibilityState === "visible" && navigator.onLine,
}: {
  intervalMs?: number;
  debounceMs?: number;
  target?: EventTarget;
  canSearch?: () => boolean;
} = {}) {
  const controller = new AbortController();
  let pending = false;
  let timer: ReturnType<typeof setTimeout>;
  const run = async () => {
    if (controller.signal.aborted || pending) return;
    clearTimeout(timer);
    if (canSearch()) {
      pending = true;
      try {
        await search(controller.signal);
      } catch {
        // A failed search is retried while the page remains active.
      } finally {
        pending = false;
      }
    }
    if (!controller.signal.aborted) timer = setTimeout(() => void run(), intervalMs);
  };
  const resume = () => { if (canSearch()) void run(); };
  timer = setTimeout(() => void run(), debounceMs);
  target.addEventListener("online", resume);
  target.addEventListener("visibilitychange", resume);
  return () => {
    controller.abort();
    clearTimeout(timer);
    target.removeEventListener("online", resume);
    target.removeEventListener("visibilitychange", resume);
  };
}
