import { useSyncExternalStore } from "react";

function subscribe() { return () => {}; }

export function useProfileReady() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
