import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { Clock, MapPin, Navigation, Pencil, X, RotateCcw, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface CustomerRide {
  id: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupTime: string;
  price: number;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  driverId?: string | null;
}

interface CustomerRideCardProps {
  ride: CustomerRide;
  variant: "planned" | "past";
  onEdit?: (ride: CustomerRide) => void;
  onCancel?: (id: string) => void;
  onRebook?: (ride: CustomerRide) => void;
  onRate?: (ride: CustomerRide) => void;
  rating?: number;
}

const STATUS_CONFIG = {
  pending: {
    label: "Waiting for driver",
    className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  },
  accepted: {
    label: "Driver assigned",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  in_progress: {
    label: "In progress",
    className: "bg-primary/10 text-primary",
  },
  completed: {
    label: "Completed",
    className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
};

const canCancel = (pickupTime: string): boolean => {
  const pickup = new Date(pickupTime);
  const now = new Date();
  const hoursUntilPickup = (pickup.getTime() - now.getTime()) / (1000 * 60 * 60);
  return hoursUntilPickup > 24;
};

const getHoursUntilPickup = (pickupTime: string): number => {
  const pickup = new Date(pickupTime);
  const now = new Date();
  return Math.max(0, (pickup.getTime() - now.getTime()) / (1000 * 60 * 60));
};

const CustomerRideCard = ({
  ride,
  variant,
  onEdit,
  onCancel,
  onRebook,
  onRate,
  rating,
}: CustomerRideCardProps) => {
  const pickupDate = new Date(ride.pickupTime);
  const statusConfig = STATUS_CONFIG[ride.status];
  const canCancelRide = canCancel(ride.pickupTime);
  const hoursLeft = getHoursUntilPickup(ride.pickupTime);
  const showRateButton = variant === "past" && ride.status === "completed" && !rating;

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        {/* Date Header */}
        <div className="bg-muted px-4 py-2 border-b border-border">
          <span className="text-sm font-medium text-foreground">
            {format(pickupDate, "d MMM yyyy", { locale: nl })}
          </span>
        </div>

        {/* Time and Status Row */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-medium">
              {format(pickupDate, "HH:mm")}
            </span>
          </div>
          <Badge className={statusConfig.className} variant="secondary">
            {statusConfig.label}
          </Badge>
        </div>

        {/* Route */}
        <div className="px-4 py-3 space-y-2 border-b border-border">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 shrink-0" />
            <span className="text-sm text-foreground line-clamp-1">
              {ride.pickupLocation}
            </span>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
            <span className="text-sm text-foreground line-clamp-1">
              {ride.dropoffLocation}
            </span>
          </div>
        </div>

        {/* Price and Actions */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">
            EUR {ride.price.toFixed(2)}
          </span>

          <div className="flex items-center gap-2">
            {variant === "planned" && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit?.(ride)}
                  className="h-8 px-3"
                >
                  <Pencil className="w-4 h-4 mr-1" />
                  Edit
                </Button>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onCancel?.(ride.id)}
                          disabled={!canCancelRide}
                          className="h-8 px-3 text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <X className="w-4 h-4 mr-1" />
                          Cancel
                        </Button>
                      </div>
                    </TooltipTrigger>
                    {!canCancelRide && (
                      <TooltipContent>
                        <p>
                          Cancellation is only possible more than 24 hours before pickup.
                          {hoursLeft > 0 && ` (${Math.round(hoursLeft)}h remaining)`}
                        </p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              </>
            )}

            {variant === "past" && ride.status === "completed" && (
              <div className="flex items-center gap-2">
                {rating ? (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="w-4 h-4 fill-primary text-primary" />
                    <span>{rating}/5</span>
                  </div>
                ) : (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => onRate?.(ride)}
                    className="h-8 px-3"
                  >
                    <Star className="w-4 h-4 mr-1" />
                    Beoordeel
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onRebook?.(ride)}
                  className="h-8 px-3"
                >
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Opnieuw boeken
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomerRideCard;
