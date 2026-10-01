import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState } from "react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CustomerRide } from "./CustomerRideCard";

interface CancelRideDialogProps {
  ride: CustomerRide | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string) => void;
}

const CancelRideDialog = ({
  ride,
  open,
  onOpenChange,
  onConfirm,
}: CancelRideDialogProps) => {
  const [isCancelling, setIsCancelling] = useState(false);
  useUpdateBlocker("customer-cancel-ride", open || isCancelling);

  const handleConfirm = async () => {
    if (!ride) return;

    setIsCancelling(true);
    
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 500));
    
    onConfirm(ride.id);
    setIsCancelling(false);
    onOpenChange(false);
  };

  if (!ride) return null;

  const pickupDate = new Date(ride.pickupTime);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>Cancel Ride</DialogTitle>
              <DialogDescription className="mt-1">
                This action cannot be undone.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4">
          <div className="bg-muted rounded-lg p-4 space-y-2">
            <div className="text-sm">
              <span className="text-muted-foreground">Date: </span>
              <span className="font-medium text-foreground">
                {format(pickupDate, "d MMMM yyyy", { locale: nl })} at {format(pickupDate, "HH:mm")}
              </span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">From: </span>
              <span className="font-medium text-foreground">{ride.pickupLocation}</span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground">To: </span>
              <span className="font-medium text-foreground">{ride.dropoffLocation}</span>
            </div>
          </div>

          <p className="text-sm text-muted-foreground mt-4">
            Are you sure you want to cancel this ride? You will receive a full refund if applicable.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep Ride
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isCancelling}
          >
            {isCancelling ? "Cancelling..." : "Cancel Ride"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CancelRideDialog;
