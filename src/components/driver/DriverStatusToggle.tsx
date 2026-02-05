import { useState } from "react";
import { Loader2, ChevronDown, Power, Coffee, PowerOff, Circle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useUpdateDriverStatus } from "@/hooks/useCurrentDriver";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type DriverStatus = "online" | "offline" | "break";

interface DriverStatusToggleProps {
  currentStatus: "online" | "offline" | "on_ride" | "break";
  disabled?: boolean;
}

const statusConfig = {
  online: {
    icon: Power,
    bgClass: "bg-green-500",
    textClass: "text-green-600 dark:text-green-400",
    borderClass: "border-green-500/30",
    bgHoverClass: "hover:bg-green-500/10",
    dotClass: "bg-green-500",
  },
  offline: {
    icon: PowerOff,
    bgClass: "bg-muted-foreground",
    textClass: "text-muted-foreground",
    borderClass: "border-muted-foreground/30",
    bgHoverClass: "hover:bg-muted/50",
    dotClass: "bg-muted-foreground",
  },
  break: {
    icon: Coffee,
    bgClass: "bg-amber-500",
    textClass: "text-amber-600 dark:text-amber-400",
    borderClass: "border-amber-500/30",
    bgHoverClass: "hover:bg-amber-500/10",
    dotClass: "bg-amber-500",
  },
  on_ride: {
    icon: Circle,
    bgClass: "bg-blue-500",
    textClass: "text-blue-600 dark:text-blue-400",
    borderClass: "border-blue-500/30",
    bgHoverClass: "",
    dotClass: "bg-blue-500 animate-pulse",
  },
};

export function DriverStatusToggle({ currentStatus, disabled }: DriverStatusToggleProps) {
  const { t } = useTranslation("driver");
  const { updateStatus } = useUpdateDriverStatus();
  const queryClient = useQueryClient();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const isOnRide = currentStatus === "on_ride";
  const config = statusConfig[currentStatus];
  const StatusIcon = config.icon;

  const handleStatusChange = async (newStatus: DriverStatus) => {
    if (newStatus === currentStatus || isUpdating || disabled || isOnRide) return;
    
    setIsOpen(false);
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

  const selectableStatuses: DriverStatus[] = ["online", "break", "offline"];

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger
        disabled={isUpdating || disabled || isOnRide}
        className={cn(
          "w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-2 transition-all duration-200 outline-none",
          config.borderClass,
          config.bgHoverClass,
          "bg-background",
          isOnRide && "cursor-not-allowed opacity-80",
          !isOnRide && !disabled && "cursor-pointer"
        )}
      >
        <div className="flex items-center gap-3">
          {/* Pulsing status dot */}
          <div className="relative">
            <div className={cn(
              "w-3 h-3 rounded-full",
              config.dotClass
            )} />
            {(currentStatus === "online" || currentStatus === "on_ride") && (
              <div className={cn(
                "absolute inset-0 w-3 h-3 rounded-full animate-ping opacity-75",
                config.dotClass
              )} />
            )}
          </div>
          
          {/* Status text */}
          <div className="flex flex-col items-start">
            <span className={cn("font-semibold text-base", config.textClass)}>
              {isUpdating ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("status.updating")}
                </span>
              ) : (
                t(`status.${currentStatus === "on_ride" ? "onRide" : currentStatus}`)
              )}
            </span>
            {isOnRide && (
              <span className="text-xs text-muted-foreground">
                {t("status.cannotChange")}
              </span>
            )}
          </div>
        </div>

        {/* Dropdown indicator */}
        {!isOnRide && !disabled && (
          <ChevronDown className={cn(
            "w-5 h-5 text-muted-foreground transition-transform duration-200",
            isOpen && "rotate-180"
          )} />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent 
        align="start" 
        className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-[200px]"
      >
        {selectableStatuses.map((status) => {
          const statusConf = statusConfig[status];
          const Icon = statusConf.icon;
          const isActive = status === currentStatus;

          return (
            <DropdownMenuItem
              key={status}
              onClick={() => handleStatusChange(status)}
              className={cn(
                "flex items-center gap-3 py-3 cursor-pointer",
                isActive && "bg-secondary"
              )}
            >
              <div className={cn(
                "w-2.5 h-2.5 rounded-full",
                statusConf.dotClass
              )} />
              <Icon className={cn("w-4 h-4", statusConf.textClass)} />
              <span className={cn(
                "font-medium",
                isActive ? statusConf.textClass : "text-foreground"
              )}>
                {t(`status.${status}`)}
              </span>
              {isActive && (
                <span className="ml-auto text-xs text-muted-foreground">
                  ✓
                </span>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
