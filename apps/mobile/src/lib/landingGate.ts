import { useSyncExternalStore } from "react";

// Shared flag so the tab layout can hide its header and bottom tab bar while the
// first-run language picker (landing gate) is being shown on the Home screen.
let landingGateOpen = false;
const listeners = new Set<() => void>();

export function setLandingGate(open: boolean) {
  if (landingGateOpen === open) return;
  landingGateOpen = open;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLandingGate() {
  return useSyncExternalStore(subscribe, () => landingGateOpen, () => false);
}
