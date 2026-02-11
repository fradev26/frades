import { useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";

interface UseDriverProximityNotificationOptions {
  etaMinutes: number | null;
  isActive: boolean;
  driverName: string | null;
  rideId?: string;
  proximityThreshold?: number; // minutes
}

/**
 * Hook to send browser notifications when driver is within X minutes of pickup location
 */
export const useDriverProximityNotification = ({
  etaMinutes,
  isActive,
  driverName,
  rideId,
  proximityThreshold = 2,
}: UseDriverProximityNotificationOptions) => {
  const hasNotifiedArrival = useRef(false);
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
  const sendNotification = useCallback((title: string, body: string) => {
    // Always show toast
    toast.success(body, { duration: 8000 });

    // Try browser notification if permitted
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, {
          body,
          icon: "/favicon.ico",
          tag: `driver-proximity-${rideId}`,
          requireInteraction: false,
        });
      } catch (err) {
        console.error("Notification error:", err);
      }
    }
  }, [rideId]);

  // Reset notification state when ride becomes inactive
  useEffect(() => {
    if (!isActive) {
      hasNotifiedArrival.current = false;
    }
  }, [isActive]);

  // Check and send notifications
  useEffect(() => {
    if (!isActive || etaMinutes === null || etaMinutes === undefined) return;

    // Request permission when tracking starts
    requestPermission();

    // Notification when driver is within threshold
    if (etaMinutes <= proximityThreshold && !hasNotifiedArrival.current) {
      hasNotifiedArrival.current = true;
      const driverNameText = driverName || "Je chauffeur";
      
      if (etaMinutes <= 1) {
        sendNotification(
          "🚗 Chauffeur is er bijna!",
          `${driverNameText} is minder dan 1 minuut van je af!`
        );
      } else {
        sendNotification(
          "🚗 Chauffeur nadert",
          `${driverNameText} is binnen ${etaMinutes} minuut${etaMinutes !== 1 ? "en" : ""} bij je!`
        );
      }
    }
  }, [etaMinutes, isActive, proximityThreshold, driverName, requestPermission, sendNotification]);

  return {
    requestPermission,
    hasNotified: hasNotifiedArrival.current,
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
