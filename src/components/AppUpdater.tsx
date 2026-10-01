import { useEffect, useRef } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Button } from "@/components/ui/button";
import { decideReload, useBlockerList } from "@/lib/updateBlockers";

const CHECK_MS = 5 * 60_000;

const isPreviewContext = () => {
  const h = window.location.hostname;
  let inIframe = false;
  try { inIframe = window.self !== window.top; } catch { inIframe = true; }
  return !import.meta.env.PROD || inIframe || h.startsWith("id-preview--") || h.startsWith("preview--") ||
    h.endsWith("lovableproject.com") || h.endsWith("lovableproject-dev.com");
};

/** Single central place that registers the service worker and applies updates safely. */
const AppUpdaterInner = () => {
  const regRef = useRef<ServiceWorkerRegistration | undefined>();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      regRef.current = reg;
      reg?.update().catch(() => {});
    },
  });

  // Check at start, every 5 min, on becoming visible and on reconnect
  useEffect(() => {
    const check = () => { if (navigator.onLine) regRef.current?.update().catch(() => {}); };
    const onVis = () => { if (document.visibilityState === "visible") check(); };
    const id = window.setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", check);
    };
  }, []);

  const blockers = useBlockerList();
  const decision = decideReload(needRefresh, blockers);

  useEffect(() => {
    if (decision === "reload") updateServiceWorker(true);
  }, [decision, updateServiceWorker]);

  if (decision !== "defer") return null;
  return (
    <div className="fixed top-0 inset-x-0 z-[70] pt-safe bg-foreground text-background">
      <div className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
        <span>Nieuwe versie beschikbaar – wordt geladen na deze rit</span>
        <Button size="sm" variant="secondary" disabled>Nu bijwerken</Button>
      </div>
    </div>
  );
};

export const AppUpdater = () => {
  useEffect(() => {
    if (!isPreviewContext()) return;
    navigator.serviceWorker?.getRegistrations?.().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  }, []);
  if (isPreviewContext()) return null;
  return <AppUpdaterInner />;
};
