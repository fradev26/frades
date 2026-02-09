import { useState, useEffect, useMemo } from "react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { Euro, Clock, Loader2, Car } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDrivers } from "@/hooks/useDrivers";
import { useUpsertDailyReceipt } from "@/hooks/useDriverDailyReceipt";
import { DailyReceipt } from "@/hooks/useDailyReceipts";

interface AdminReceiptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  existingReceipt?: DailyReceipt | null;
}

export function AdminReceiptDialog({
  open,
  onOpenChange,
  date,
  existingReceipt,
}: AdminReceiptDialogProps) {
  const { data: drivers } = useDrivers();
  const upsertMutation = useUpsertDailyReceipt();

  const [driverId, setDriverId] = useState("");
  const [hoursWorked, setHoursWorked] = useState("");
  const [amount, setAmount] = useState("");
  const [rideCount, setRideCount] = useState("");

  useEffect(() => {
    if (existingReceipt) {
      setDriverId(existingReceipt.driver_id);
      setAmount(existingReceipt.amount.toString());
      setHoursWorked(existingReceipt.hours_worked?.toString() ?? "");
      setRideCount(existingReceipt.ride_count?.toString() ?? "");
    } else {
      setDriverId("");
      setAmount("");
      setHoursWorked("");
      setRideCount("");
    }
  }, [existingReceipt, open]);

  const parsedHours = parseFloat(hoursWorked.replace(",", "."));
  const parsedAmount = parseFloat(amount.replace(",", "."));
  const parsedRideCount = parseInt(rideCount, 10);

  const hourlyRate = useMemo(() => {
    if (!isNaN(parsedHours) && parsedHours > 0 && !isNaN(parsedAmount) && parsedAmount > 0) {
      return parsedAmount / parsedHours;
    }
    return null;
  }, [parsedHours, parsedAmount]);

  const handleSubmit = async () => {
    if (!driverId || isNaN(parsedAmount) || parsedAmount <= 0) return;

    await upsertMutation.mutateAsync({
      driverId,
      date: new Date(date),
      amount: parsedAmount,
      hoursWorked: !isNaN(parsedHours) && parsedHours > 0 ? parsedHours : undefined,
      rideCount: !isNaN(parsedRideCount) && parsedRideCount > 0 ? parsedRideCount : undefined,
      existingId: existingReceipt?.id,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {existingReceipt ? "Ontvangst bewerken" : "Ontvangst toevoegen"} —{" "}
            {date ? format(new Date(date + "T00:00:00"), "EEEE d MMMM yyyy", { locale: nl }) : ""}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Driver select */}
          <div className="space-y-2">
            <Label>Chauffeur</Label>
            <Select value={driverId} onValueChange={setDriverId} disabled={!!existingReceipt}>
              <SelectTrigger>
                <SelectValue placeholder="Selecteer chauffeur" />
              </SelectTrigger>
              <SelectContent>
                {drivers?.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.profile?.full_name || d.profile?.email || d.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Hours worked */}
          <div className="space-y-2">
            <Label>Gewerkte uren</Label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                inputMode="decimal"
                placeholder="0,0"
                value={hoursWorked}
                onChange={(e) => setHoursWorked(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label>Omzet</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          {/* Ride count */}
          <div className="space-y-2">
            <Label>Aantal ritten</Label>
            <div className="relative">
              <Car className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="number"
                inputMode="numeric"
                placeholder="0"
                value={rideCount}
                onChange={(e) => setRideCount(e.target.value)}
                className="pl-10"
                min="0"
              />
            </div>
          </div>

          {/* Hourly rate */}
          {hourlyRate !== null && (
            <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm font-medium flex items-center justify-between">
              <span>Omzet per uur</span>
              <span className="text-primary">€ {hourlyRate.toFixed(2)}/uur</span>
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={upsertMutation.isPending || !amount || !driverId}
            className="w-full"
          >
            {upsertMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Opslaan...
              </>
            ) : existingReceipt ? (
              "Bijwerken"
            ) : (
              "Opslaan"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
