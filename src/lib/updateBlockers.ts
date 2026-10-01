import { useEffect, useSyncExternalStore } from "react";

// Central registry of "user is busy" reasons that must postpone an app reload.
const blockers = new Set<string>();
const listeners = new Set<() => void>();
let snapshot = 0;
const emit = () => { snapshot++; listeners.forEach((l) => l()); };

export const addBlocker = (key: string) => { if (!blockers.has(key)) { blockers.add(key); emit(); } };
export const removeBlocker = (key: string) => { if (blockers.delete(key)) emit(); };
export const getBlockers = () => [...blockers];
export const subscribeBlockers = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Pure decision: reload now, postpone, or nothing to do. */
export function decideReload(updateReady: boolean, activeBlockers: string[]): "none" | "reload" | "defer" {
  if (!updateReady) return "none";
  return activeBlockers.length === 0 ? "reload" : "defer";
}

/** Register a blocker while `active` is true. */
export function useUpdateBlocker(key: string, active: boolean) {
  useEffect(() => {
    if (!active) return;
    addBlocker(key);
    return () => removeBlocker(key);
  }, [key, active]);
}

export function useBlockerList() {
  useSyncExternalStore(subscribeBlockers, () => snapshot);
  return getBlockers();
}

export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION ?? "dev";
