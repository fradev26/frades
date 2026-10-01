import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Clock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";
import { CustomerRide } from "./CustomerRideCard";

interface EditRideDialogProps {
  ride: CustomerRide | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updatedRide: CustomerRide) => void;
}

const EditRideDialog = ({
  ride,
  open,
  onOpenChange,
  onSave,
}: EditRideDialogProps) => {
  useUpdateBlocker("customer-edit-ride", open);
  const [pickupLocation, setPickupLocation] = useState(ride?.pickupLocation || "");
  const [dropoffLocation, setDropoffLocation] = useState(ride?.dropoffLocation || "");
  const [date, setDate] = useState<Date | undefined>(
    ride ? new Date(ride.pickupTime) : undefined
  );
  const [time, setTime] = useState(
    ride ? format(new Date(ride.pickupTime), "HH:mm") : "12:00"
  );
  const [isSaving, setIsSaving] = useState(false);

  // Reset form when ride changes
  useState(() => {
    if (ride) {
      setPickupLocation(ride.pickupLocation);
      setDropoffLocation(ride.dropoffLocation);
      setDate(new Date(ride.pickupTime));
      setTime(format(new Date(ride.pickupTime), "HH:mm"));
    }
  });

  const handleSave = async () => {
    if (!ride || !date || !pickupLocation || !dropoffLocation) return;

    // Enforce minimum 90-minute lead time
    const [h, m] = time.split(":").map(Number);
    const newPickup = new Date(date);
    newPickup.setHours(h, m, 0, 0);
    const minTime = new Date();
    minTime.setMinutes(minTime.getMinutes() + 90);
    if (newPickup < minTime) return;

    setIsSaving(true);
    
    // Combine date and time
    const [hours, minutes] = time.split(":").map(Number);
    const newPickupTime = new Date(date);
    newPickupTime.setHours(hours, minutes, 0, 0);

    const updatedRide: CustomerRide = {
      ...ride,
      pickupLocation,
      dropoffLocation,
      pickupTime: newPickupTime.toISOString(),
    };

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 500));
    
    onSave(updatedRide);
    setIsSaving(false);
    onOpenChange(false);
  };

  const isValid = pickupLocation && dropoffLocation && date && time;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Ride</DialogTitle>
          <DialogDescription>
            Make changes to your ride. Modifications are free of charge.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Pickup Location */}
          <div className="space-y-2">
            <Label htmlFor="pickup">Pickup Location</Label>
            <AddressAutocomplete
              value={pickupLocation}
              onChange={setPickupLocation}
              onSelect={(address) => setPickupLocation(address)}
              placeholder="Enter pickup address"
              variant="pickup"
            />
          </div>

          {/* Dropoff Location */}
          <div className="space-y-2">
            <Label htmlFor="dropoff">Dropoff Location</Label>
            <AddressAutocomplete
              value={dropoffLocation}
              onChange={setDropoffLocation}
              onSelect={(address) => setDropoffLocation(address)}
              placeholder="Enter destination"
              variant="destination"
            />
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "d MMM yyyy") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    disabled={(date) => date < new Date()}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Time</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!isValid || isSaving}>
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditRideDialog;
