import { useEffect, useRef, useCallback } from "react";
import { usePricingConfig } from "@/hooks/usePricing";
import { toast } from "sonner";

interface UseWaitingNotificationOptions {
  elapsedMinutes: number;
  isRunning: boolean;
  rideId?: string;
}

/**
 * Hook to send browser notifications when waiting time is about to exceed free period
 */
export const useWaitingNotification = ({
  elapsedMinutes,
  isRunning,
  rideId,
}: UseWaitingNotificationOptions) => {
  const { data: pricing } = usePricingConfig();
  const freeMinutes = pricing?.free_waiting_minutes ?? 10;
  const notificationThreshold = (pricing as any)?.waiting_notification_threshold ?? 5;
  
  const hasNotifiedWarning = useRef(false);
  const hasNotifiedExceeded = useRef(false);
  const hasRequestedPermission = useRef(false);

  // Request notification permission
  const requestPermission = useCallback(async () => {
    if (hasRequestedPermission.current) return;
    hasRequestedPermission.current = true;

    if (!("Notification" in window)) {
      console.log("Browser does not support notifications");
      return;
    }

    if (Notification.permission === "default") {
      await Notification.requestPermission();
    }
  }, []);

  // Send browser notification
  const sendNotification = useCallback((title: string, body: string, tag: string) => {
    // Always show toast
    if (tag === "warning") {
      toast.warning(body, { duration: 10000 });
    } else {
      toast.error(body, { duration: 15000 });
    }

    // Try browser notification if permitted
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, {
          body,
          icon: "/favicon.ico",
          tag: `waiting-${tag}-${rideId}`,
          requireInteraction: true,
        });
      } catch (err) {
        console.error("Notification error:", err);
      }
    }
  }, [rideId]);

  // Reset notification states when timer stops
  useEffect(() => {
    if (!isRunning) {
      hasNotifiedWarning.current = false;
      hasNotifiedExceeded.current = false;
    }
  }, [isRunning]);

  // Check and send notifications
  useEffect(() => {
    if (!isRunning) return;

    // Request permission when timer starts
    requestPermission();

    const warningThreshold = freeMinutes - notificationThreshold;
    
    // Warning notification (X minutes before free period ends)
    if (elapsedMinutes >= warningThreshold && elapsedMinutes < freeMinutes && !hasNotifiedWarning.current) {
      hasNotifiedWarning.current = true;
      const remainingFree = freeMinutes - elapsedMinutes;
      sendNotification(
        "⏰ Wachttijd Waarschuwing",
        `Nog ${remainingFree} ${remainingFree === 1 ? "minuut" : "minuten"} gratis wachttijd over!`,
        "warning"
      );
    }

    // Exceeded notification (when free period ends)
    if (elapsedMinutes >= freeMinutes && !hasNotifiedExceeded.current) {
      hasNotifiedExceeded.current = true;
      sendNotification(
        "💰 Wachttijd Overschreden",
        "Gratis wachttijd is verstreken. Extra kosten worden nu berekend.",
        "exceeded"
      );
    }
  }, [elapsedMinutes, isRunning, freeMinutes, notificationThreshold, requestPermission, sendNotification]);

  return {
    requestPermission,
    freeMinutes,
    notificationThreshold,
    warningMinutes: freeMinutes - notificationThreshold,
  };
};

/**
 * Standalone function to check notification permission status
 */
export const getNotificationPermission = (): NotificationPermission | "unsupported" => {
  if (!("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
};

/**
 * Request notification permission with UI feedback
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!("Notification" in window)) {
    toast.error("Je browser ondersteunt geen notificaties");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission === "denied") {
    toast.error("Notificaties zijn geblokkeerd. Schakel ze in via je browserinstellingen.");
    return false;
  }

  const permission = await Notification.requestPermission();
  
  if (permission === "granted") {
    toast.success("Notificaties ingeschakeld!");
    return true;
  } else {
    toast.warning("Notificaties niet toegestaan");
    return false;
  }
};
