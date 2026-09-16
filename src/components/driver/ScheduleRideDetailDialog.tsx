import { useState } from "react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { MapPin, Clock, Euro, User, Phone, Mail, FileText, Route, Timer, Navigation, Trash2, Loader2, CheckCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DriverRide } from "@/hooks/useDriverRides";
import { openNavigationApp } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { RideCompletionSheet } from "@/components/driver/RideCompletionSheet";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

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
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [completionOpen, setCompletionOpen] = useState(false);
  const queryClient = useQueryClient();

  if (!ride) return null;

  const pickupTime = new Date(ride.pickup_time);
  const status = statusLabels[ride.status] || statusLabels.pending;
  const canCancel = ride.status !== "completed" && ride.status !== "cancelled";
  // Forgotten ride: accepted/in_progress but pickup time already passed
  const canComplete =
    (ride.status === "accepted" || ride.status === "in_progress") &&
    pickupTime.getTime() < Date.now();

  const handleNavigate = (address: string) => {
    openNavigationApp(address, true);
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const { error } = await supabase
        .from("rides")
        .update({ status: "cancelled" })
        .eq("id", ride.id);
      if (error) throw error;
      toast.success("Rit geannuleerd");
      queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
      queryClient.invalidateQueries({ queryKey: ["driver-rides-week"] });
      setConfirmOpen(false);
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message || "Kon rit niet annuleren");
    } finally {
      setCancelling(false);
    }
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

          {(canComplete || canCancel) && <Separator />}

          {canComplete && (
            <Button
              variant="taxi"
              className="w-full"
              onClick={() => setCompletionOpen(true)}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Rit afronden
            </Button>
          )}

          {canCancel && (
            <Button
              variant="destructive"
              className="w-full"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Rit annuleren
            </Button>
          )}
        </div>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Rit annuleren?</AlertDialogTitle>
              <AlertDialogDescription>
                Weet je zeker dat deze rit niet doorgaat? De rit wordt op geannuleerd gezet en verdwijnt uit je planning.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={cancelling}>Terug</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleCancel();
                }}
                disabled={cancelling}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ja, annuleren"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <RideCompletionSheet
          ride={ride}
          open={completionOpen}
          onOpenChange={(open) => {
            setCompletionOpen(open);
            if (!open) {
              queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
              queryClient.invalidateQueries({ queryKey: ["driver-rides-week"] });
              onOpenChange(false);
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
