import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useUpdateDriverStatus } from "@/hooks/useCurrentDriver";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type DriverStatus = "online" | "offline" | "break";

interface DriverStatusToggleProps {
  currentStatus: "online" | "offline" | "on_ride" | "break";
  disabled?: boolean;
}

export function DriverStatusToggle({ currentStatus, disabled }: DriverStatusToggleProps) {
  const { t } = useTranslation("driver");
  const { updateStatus } = useUpdateDriverStatus();
  const queryClient = useQueryClient();
  const [isUpdating, setIsUpdating] = useState(false);

  // Map on_ride to online for display (driver can't change status while on ride)
  const displayStatus = currentStatus === "on_ride" ? "online" : currentStatus;

  const statuses: { value: DriverStatus; label: string; color: string; bgColor: string }[] = [
    { 
      value: "online", 
      label: t("status.online"), 
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-500"
    },
    { 
      value: "offline", 
      label: t("status.offline"), 
      color: "text-muted-foreground",
      bgColor: "bg-muted-foreground"
    },
    { 
      value: "break", 
      label: t("status.break"), 
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-500"
    },
  ];

  const handleStatusChange = async (newStatus: DriverStatus) => {
    if (newStatus === displayStatus || isUpdating || disabled || currentStatus === "on_ride") return;
    
    setIsUpdating(true);
    try {
      await updateStatus(newStatus);
      await queryClient.invalidateQueries({ queryKey: ["current-driver"] });
      toast.success(t(`status.${newStatus === "online" ? "goOnline" : newStatus === "offline" ? "goOffline" : "takeBreak"}`));
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Status update failed");
    } finally {
      setIsUpdating(false);
    }
  };

  const isOnRide = currentStatus === "on_ride";

  return (
    <div className="w-full">
      {isOnRide && (
        <p className="text-xs text-muted-foreground text-center mb-2">
          {t("status.onRide")} - {t("status.statusLabel")}
        </p>
      )}
      <div className={cn(
        "flex rounded-xl bg-secondary p-1 gap-1",
        (isUpdating || isOnRide) && "opacity-70"
      )}>
        {statuses.map(({ value, label, color, bgColor }) => {
          const isActive = displayStatus === value;
          
          return (
            <button
              key={value}
              onClick={() => handleStatusChange(value)}
              disabled={isUpdating || disabled || isOnRide}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-background shadow-sm"
                  : "hover:bg-background/50",
                isActive ? color : "text-muted-foreground",
                (isUpdating || isOnRide) && "cursor-not-allowed"
              )}
            >
              {isUpdating && isActive ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <div className={cn(
                  "w-2 h-2 rounded-full transition-colors",
                  isActive ? bgColor : "bg-muted-foreground/30"
                )} />
              )}
              <span className="hidden xs:inline">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
