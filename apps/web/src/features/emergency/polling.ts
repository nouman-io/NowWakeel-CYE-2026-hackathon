export const urgentConnectionEvent = "wakeelnow:urgent-connection";
const connections = new WeakMap<EventTarget, boolean>();

export function publishUrgentConnection(connected: boolean, target: EventTarget = window) {
  connections.set(target, connected);
  target.dispatchEvent(new CustomEvent(urgentConnectionEvent, { detail: connected }));
}

// Realtime delivers changes immediately; polling remains a safety net for missed events.
export function startUrgentPolling(refresh: () => void, {
  fallbackMs = 3000,
  connectedMs = 12000,
  target = window,
  canRefresh = () => document.visibilityState === "visible" && navigator.onLine,
}: {
  fallbackMs?: number;
  connectedMs?: number;
  target?: EventTarget;
  canRefresh?: () => boolean;
} = {}) {
  const poll = () => { if (canRefresh()) refresh(); };
  let timer = setInterval(poll, connections.get(target) ? connectedMs : fallbackMs);
  const connection = (event: Event) => {
    clearInterval(timer);
    timer = setInterval(poll, (event as CustomEvent<boolean>).detail ? connectedMs : fallbackMs);
  };
  target.addEventListener(urgentConnectionEvent, connection);
  return () => {
    clearInterval(timer);
    target.removeEventListener(urgentConnectionEvent, connection);
  };
}
