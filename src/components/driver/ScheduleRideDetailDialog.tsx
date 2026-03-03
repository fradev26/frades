import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { MapPin, Clock, Euro, User, Phone, Mail, FileText, Route, Timer, Navigation } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DriverRide } from "@/hooks/useDriverRides";
import { openNavigationApp } from "@/lib/utils";

interface ScheduleRideDetailDialogProps {
  ride: DriverRide | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusLabels: Record<string, { label: string; className: string }> = {
  pending: { label: "Wachtend", className: "bg-yellow-500/10 text-yellow-700 border-yellow-500/30" },
  accepted: { label: "Geaccepteerd", className: "bg-blue-500/10 text-blue-700 border-blue-500/30" },
  in_progress: { label: "Bezig", className: "bg-green-500/10 text-green-700 border-green-500/30" },
  completed: { label: "Voltooid", className: "bg-muted text-muted-foreground" },
  cancelled: { label: "Geannuleerd", className: "bg-destructive/10 text-destructive" },
};

export function ScheduleRideDetailDialog({ ride, open, onOpenChange }: ScheduleRideDetailDialogProps) {
  if (!ride) return null;

  const pickupTime = new Date(ride.pickup_time);
  const status = statusLabels[ride.status] || statusLabels.pending;

  const handleNavigate = (address: string) => {
    openNavigationApp(address, true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Ritdetails</span>
            <Badge variant="outline" className={status.className}>
              {status.label}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Date & Time */}
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">
              {format(pickupTime, "EEEE d MMMM yyyy 'om' HH:mm", { locale: nl })}
            </span>
          </div>

          <Separator />

          {/* Locations */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-green-600" />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Ophaallocatie</p>
                <p className="text-sm font-medium">{ride.pickup_location}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleNavigate(ride.pickup_location)}>
                <Route className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Bestemming</p>
                <p className="text-sm font-medium">{ride.dropoff_location}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleNavigate(ride.dropoff_location)}>
                <Route className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <Separator />

          {/* Customer Info */}
          {ride.customer_name && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-muted-foreground" />
                <span>{ride.customer_name}</span>
              </div>
              {ride.customer_phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <a href={`tel:${ride.customer_phone}`} className="text-primary hover:underline">
                    {ride.customer_phone}
                  </a>
                </div>
              )}
              {ride.customer_email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{ride.customer_email}</span>
                </div>
              )}
            </div>
          )}

          {/* Ride Details */}
          <div className="grid grid-cols-2 gap-3">
            {ride.price != null && (
              <div className="flex items-center gap-2 text-sm">
                <Euro className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold">€{ride.price.toFixed(2)}</span>
              </div>
            )}
            {ride.estimated_duration_minutes != null && (
              <div className="flex items-center gap-2 text-sm">
                <Timer className="h-4 w-4 text-muted-foreground" />
                <span>{ride.estimated_duration_minutes} min</span>
              </div>
            )}
            {ride.estimated_distance_km != null && (
              <div className="flex items-center gap-2 text-sm">
                <Route className="h-4 w-4 text-muted-foreground" />
                <span>{ride.estimated_distance_km} km</span>
              </div>
            )}
            {ride.travel_time_from_previous != null && ride.travel_time_from_previous > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <Navigation className="h-4 w-4 text-amber-500" />
                <span className="text-amber-700 dark:text-amber-400">Aanrijdtijd: {ride.travel_time_from_previous} min</span>
              </div>
            )}
          </div>

          {/* Notes */}
          {ride.notes && (
            <>
              <Separator />
              <div className="flex items-start gap-2 text-sm">
                <FileText className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <p className="text-muted-foreground">{ride.notes}</p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
