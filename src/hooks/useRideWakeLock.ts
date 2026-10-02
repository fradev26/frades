import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export type WakeLockStatus = "idle" | "active" | "unsupported" | "failed";

const BACKGROUND_HINT_MS = 2 * 60_000;
export const BACKGROUND_HINT =
  "Tijdens het navigeren werden de kilometers niet gevolgd. Houd deze app open waar mogelijk; bij het afronden kan je de kilometers ingeven.";
export const START_HINT =
  "Houd de app open tijdens de rit. Navigeer je met Google Maps of Waze, dan worden de kilometers niet automatisch gevolgd.";

type Sentinel = { release: () => Promise<void>; addEventListener?: (t: "release", cb: () => void) => void };
type Nav = { wakeLock?: { request: (t: "screen") => Promise<Sentinel> } };
type Doc = { visibilityState: string };

/**
 * Pure controller (testable): keeps a screen wake lock while a ride is active and the page is visible.
 * Never throws; only reports status.
 */
export function createWakeLockController(nav: Nav, doc: Doc, onStatus: (s: WakeLockStatus) => void) {
  let sentinel: Sentinel | null = null;
  let active = false;
  let pending = false;

  const acquire = async () => {
    if (!active || sentinel || pending || doc.visibilityState !== "visible") return;
    if (!nav.wakeLock?.request) { onStatus("unsupported"); return; }
    pending = true;
    try {
      const s = await nav.wakeLock.request("screen");
      pending = false;
      if (!active) { void s.release().catch(() => {}); return; }
      sentinel = s;
      s.addEventListener?.("release", () => {
        if (sentinel === s) { sentinel = null; if (active) onStatus("idle"); }
      });
      onStatus("active");
    } catch {
      pending = false;
      onStatus("failed");
    }
  };

  const release = async () => {
    const s = sentinel;
    sentinel = null;
    if (s) { try { await s.release(); } catch { /* ignore */ } }
    onStatus("idle");
  };

  return {
    setActive: async (v: boolean) => { active = v; return v ? acquire() : release(); },
    onVisible: () => acquire(),
    dispose: () => { active = false; return release(); },
    hasLock: () => sentinel !== null,
  };
}

/** Show the ride-start hint once per ride (persisted per tab session). */
export function showRideStartHint(rideId: string) {
  const key = `frades.ride-start-hint.${rideId}`;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* ignore */ }
  toast.info(START_HINT, { duration: 8000 });
}

/** Keeps the screen on while `rideActive`; shows a one-time hint after >2 min in background. */
export const useRideWakeLock = (rideActive: boolean) => {
  const [status, setStatus] = useState<WakeLockStatus>("idle");
  const ctrlRef = useRef<ReturnType<typeof createWakeLockController> | null>(null);
  const activeRef = useRef(rideActive);
  const hiddenAtRef = useRef<number | null>(null);
  const hintShownRef = useRef(false);

  useEffect(() => {
    const ctrl = createWakeLockController(navigator as unknown as Nav, document, setStatus);
    ctrlRef.current = ctrl;
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (!activeRef.current) return;
      void ctrl.onVisible();
      if (hiddenAt && Date.now() - hiddenAt > BACKGROUND_HINT_MS && !hintShownRef.current) {
        hintShownRef.current = true;
        toast.warning(BACKGROUND_HINT, { duration: 10000 });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      void ctrl.dispose();
    };
  }, []);

  useEffect(() => {
    activeRef.current = rideActive;
    if (!rideActive) hintShownRef.current = false;
    void ctrlRef.current?.setActive(rideActive);
  }, [rideActive]);

  return status;
};
