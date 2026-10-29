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
import { OdometerFields, emptyOdometer, odometerFrom, checkOdometerState, type OdometerState } from "@/components/receipts/OdometerFields";
import { parseKm } from "@/lib/odometer";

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
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [amount, setAmount] = useState("");
  const [rideCount, setRideCount] = useState("");
  const [odo, setOdo] = useState<OdometerState>(emptyOdometer);

  useEffect(() => {
    if (existingReceipt) {
      setDriverId(existingReceipt.driver_id);
      setAmount(existingReceipt.amount.toString());
      if (existingReceipt.hours_worked != null) {
        const totalHours = existingReceipt.hours_worked;
        setHours(Math.floor(totalHours).toString());
        const mins = Math.round((totalHours - Math.floor(totalHours)) * 60);
        setMinutes(mins > 0 ? mins.toString() : "");
      } else {
        setHours("");
        setMinutes("");
      }
      setRideCount(existingReceipt.ride_count?.toString() ?? "");
      setOdo(odometerFrom(existingReceipt));
    } else {
      setOdo(emptyOdometer);
      setDriverId("");
      setAmount("");
      setHours("");
      setMinutes("");
      setRideCount("");
    }
  }, [existingReceipt, open]);

  const parsedH = parseInt(hours, 10);
  const parsedM = parseInt(minutes, 10);
  const totalHoursWorked = (isNaN(parsedH) ? 0 : parsedH) + (isNaN(parsedM) ? 0 : parsedM) / 60;
  const hasHours = totalHoursWorked > 0;
  const parsedAmount = parseFloat(amount.replace(",", "."));
  const parsedRideCount = parseInt(rideCount, 10);

  const hourlyRate = useMemo(() => {
    if (hasHours && !isNaN(parsedAmount) && parsedAmount > 0) {
      return parsedAmount / totalHoursWorked;
    }
    return null;
  }, [totalHoursWorked, hasHours, parsedAmount]);

  const odoCheck = checkOdometerState(odo, date, false);

  const handleSubmit = async () => {
    if (!driverId || isNaN(parsedAmount) || parsedAmount <= 0 || odoCheck.error) return;

    await upsertMutation.mutateAsync({
      driverId,
      date: new Date(date),
      amount: parsedAmount,
      hoursWorked: hasHours ? totalHoursWorked : undefined,
      rideCount: !isNaN(parsedRideCount) && parsedRideCount > 0 ? parsedRideCount : undefined,
      existingId: existingReceipt?.id,
      odometerStart: parseKm(odo.start),
      odometerEnd: parseKm(odo.end),
      vehicleId: odo.vehicleId || null,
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
            <Select value={driverId} onValueChange={setDriverId}>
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
            <Label>Gewerkte tijd</Label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="0"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="pl-10"
                  min="0"
                  max="24"
                />
              </div>
              <span className="text-sm text-muted-foreground">u</span>
              <div className="relative flex-1">
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="0"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  min="0"
                  max="59"
                />
              </div>
              <span className="text-sm text-muted-foreground">min</span>
            </div>
          </div>

          <OdometerFields value={odo} onChange={setOdo} date={date} driverId={driverId || undefined} required={false} />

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
            disabled={upsertMutation.isPending || !amount || !driverId || !!odoCheck.error}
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
