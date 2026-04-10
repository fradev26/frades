import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Keeps the Supabase session alive by periodically refreshing the token
 * when the driver is online or on a ride. This prevents logout during
 * active driving sessions, even when the screen is off or the tab is
 * in the background.
 */
export function useSessionKeepAlive(active: boolean) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!active) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Refresh session immediately, then every 10 minutes
    const refresh = () => {
      supabase.auth.refreshSession().catch((err) =>
        console.warn("Session refresh failed:", err)
      );
    };

    refresh();
    intervalRef.current = setInterval(refresh, 10 * 60 * 1000);

    // Also refresh when the app comes back to foreground
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [active]);
}
