import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useUpdateDriverStatus } from "@/hooks/useCurrentDriver";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type DriverStatus = "online" | "offline" | "break";
type DisplayStatus = DriverStatus | "on_ride";

interface DriverStatusToggleProps {
  currentStatus: DisplayStatus;
  disabled?: boolean;
}

const statusConfig: Record<DisplayStatus, {
  labelKey: string;
  dotClass: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
}> = {
  online: {
    labelKey: "online",
    dotClass: "bg-green-500",
    textClass: "text-green-600 dark:text-green-400",
    borderClass: "border-green-500/30",
    bgClass: "bg-green-500/5 hover:bg-green-500/10",
  },
  offline: {
    labelKey: "offline",
    dotClass: "bg-muted-foreground",
    textClass: "text-muted-foreground",
    borderClass: "border-border",
    bgClass: "bg-muted/30 hover:bg-muted/50",
  },
  break: {
    labelKey: "break",
    dotClass: "bg-amber-500",
    textClass: "text-amber-600 dark:text-amber-400",
    borderClass: "border-amber-500/30",
    bgClass: "bg-amber-500/5 hover:bg-amber-500/10",
  },
  on_ride: {
    labelKey: "onRide",
    dotClass: "bg-blue-500 animate-pulse",
    textClass: "text-blue-600 dark:text-blue-400",
    borderClass: "border-blue-500/30",
    bgClass: "bg-blue-500/5",
  },
};

// Cycle order: offline → online → break → offline
const nextStatus: Record<DriverStatus, DriverStatus> = {
  offline: "online",
  online: "break",
  break: "offline",
};

export function DriverStatusToggle({ currentStatus, disabled }: DriverStatusToggleProps) {
  const { t } = useTranslation("driver");
  const { updateStatus } = useUpdateDriverStatus();
  const queryClient = useQueryClient();
  const [isUpdating, setIsUpdating] = useState(false);

  const isOnRide = currentStatus === "on_ride";
  const config = statusConfig[currentStatus];

  const handleToggle = async () => {
    if (isUpdating || disabled || isOnRide) return;
    
    const newStatus = nextStatus[currentStatus as DriverStatus];
    if (!newStatus) return;
    
    setIsUpdating(true);
    
    try {
      await updateStatus(newStatus);
      await queryClient.invalidateQueries({ queryKey: ["current-driver"] });
      
      const toastKey = newStatus === "online" ? "goOnline" 
        : newStatus === "offline" ? "goOffline" 
        : "takeBreak";
      toast.success(t(`status.${toastKey}`));
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Status update failed");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isUpdating || disabled || isOnRide}
      className={cn(
        "w-full flex flex-col items-center justify-center gap-1 px-6 py-4 rounded-xl border-2 transition-all duration-200",
        config.borderClass,
        config.bgClass,
        isOnRide ? "cursor-not-allowed" : "cursor-pointer active:scale-[0.98]"
      )}
    >
      {isUpdating ? (
        <Loader2 className={cn("w-5 h-5 animate-spin", config.textClass)} />
      ) : (
        <span className={cn("text-xl font-bold", config.textClass)}>
          {t(`status.${config.labelKey}`)}
        </span>
      )}
      <span className="text-xs text-muted-foreground">
        {isOnRide ? t("status.cannotChange") : t("status.statusLabel")}
      </span>
    </button>
  );
}
