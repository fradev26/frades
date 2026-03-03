import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { MapPin, Clock, Euro, ChevronRight, Navigation } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DriverRide } from "@/hooks/useDriverRides";

interface ScheduleRideCardProps {
  ride: DriverRide;
  onClick?: () => void;
}

const statusConfig = {
  pending: {
    label: "Wachtend",
    variant: "warning" as const,
    className: "bg-yellow-500/10 border-yellow-500/30 text-yellow-700 dark:text-yellow-400",
  },
  accepted: {
    label: "Geaccepteerd",
    variant: "default" as const,
    className: "bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400",
  },
  in_progress: {
    label: "Bezig",
    variant: "default" as const,
    className: "bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400",
  },
  completed: {
    label: "Voltooid",
    variant: "secondary" as const,
    className: "bg-muted text-muted-foreground",
  },
  cancelled: {
    label: "Geannuleerd",
    variant: "destructive" as const,
    className: "bg-destructive/10 text-destructive",
  },
};

// Truncate address to first part (street or location name)
const truncateAddress = (address: string, maxLength = 20) => {
  const parts = address.split(",");
  const firstPart = parts[0].trim();
  if (firstPart.length <= maxLength) return firstPart;
  return firstPart.substring(0, maxLength - 2) + "...";
};

export function ScheduleRideCard({ ride, onClick }: ScheduleRideCardProps) {
  const pickupTime = new Date(ride.pickup_time);
  const status = statusConfig[ride.status] || statusConfig.pending;

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full p-2.5 rounded-lg border text-left transition-all hover:shadow-md",
        "hover:scale-[1.02] active:scale-[0.98]",
        status.className
      )}
    >
      {/* Time */}
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          <span className="font-semibold text-sm">
            {format(pickupTime, "HH:mm")}
          </span>
        </div>
        <ChevronRight className="h-3.5 w-3.5 opacity-50" />
      </div>

      {/* Locations */}
      <div className="space-y-1 text-xs">
        <div className="flex items-start gap-1.5">
          <MapPin className="h-3 w-3 mt-0.5 shrink-0 text-success" />
          <span className="truncate">{truncateAddress(ride.pickup_location)}</span>
        </div>
        <div className="flex items-start gap-1.5">
          <MapPin className="h-3 w-3 mt-0.5 shrink-0 text-destructive" />
          <span className="truncate">{truncateAddress(ride.dropoff_location)}</span>
        </div>
      </div>

      {/* Price & positioning */}
      <div className="flex items-center justify-between mt-2">
        {ride.price && (
          <div className="flex items-center gap-1 text-xs font-medium">
            <Euro className="h-3 w-3" />
            <span>{ride.price.toFixed(2)}</span>
          </div>
        )}
        {ride.travel_time_from_previous != null && ride.travel_time_from_previous > 0 && (
          <div className="flex items-center gap-0.5 text-[10px] text-amber-600 dark:text-amber-400">
            <Navigation className="h-2.5 w-2.5" />
            <span>{ride.travel_time_from_previous}min</span>
          </div>
        )}
      </div>
    </button>
  );
}
