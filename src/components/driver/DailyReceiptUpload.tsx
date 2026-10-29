import { useState, useMemo, useEffect } from "react";
import { format, isSameDay, addDays, subDays } from "date-fns";
import { nl } from "date-fns/locale";
import { Euro, Loader2, Check, Clock, Car, Ban, Pencil, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useDriverDailyReceipt, useUpsertDailyReceipt, useCanSubmitReceipt } from "@/hooks/useDriverDailyReceipt";
import { getReceiptDate } from "@/lib/receiptUtils";

const EDIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

function isWithinEditWindow(createdAt: string): boolean {
  const created = new Date(createdAt).getTime();
  return Date.now() - created < EDIT_WINDOW_MS;
}

function getRemainingSeconds(createdAt: string): number {
  const remaining = EDIT_WINDOW_MS - (Date.now() - new Date(createdAt).getTime());
  return Math.max(0, Math.ceil(remaining / 1000));
}

interface DailyReceiptUploadProps {
  driverId: string;
}

import { OdometerFields, emptyOdometer, odometerFrom, checkOdometerState, type OdometerState } from "@/components/receipts/OdometerFields";
import { parseKm } from "@/lib/odometer";

export function DailyReceiptUpload({ driverId }: DailyReceiptUploadProps) {
  const today = getReceiptDate();
  const yesterday = subDays(today, 1);

  const [receiptDay, setReceiptDay] = useState<Date>(today);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const { data: existingReceipt, isLoading } = useDriverDailyReceipt(driverId, receiptDay);
  const { canSubmit, isLoading: limitLoading, max } = useCanSubmitReceipt(receiptDay, driverId, !!existingReceipt);
  const upsertMutation = useUpsertDailyReceipt();

  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [amount, setAmount] = useState("");
  const [rideCount, setRideCount] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [odo, setOdo] = useState<OdometerState>(emptyOdometer);
  const [remainingTime, setRemainingTime] = useState(0);

  // Reset form when switching dates
  useEffect(() => {
    setHours("");
    setMinutes("");
    setAmount("");
    setRideCount("");
    setOdo(emptyOdometer);
    setIsEditing(false);
  }, [receiptDay]);

  // Track edit window countdown
  useEffect(() => {
    if (!existingReceipt?.created_at) return;
    if (!isWithinEditWindow(existingReceipt.created_at)) {
      setRemainingTime(0);
      setIsEditing(false);
      return;
    }

    setRemainingTime(getRemainingSeconds(existingReceipt.created_at));
    const interval = setInterval(() => {
      const secs = getRemainingSeconds(existingReceipt.created_at);
      setRemainingTime(secs);
      if (secs <= 0) {
        setIsEditing(false);
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [existingReceipt?.created_at]);

  // Prefill form when entering edit mode
  useEffect(() => {
    if (isEditing && existingReceipt) {
      setAmount(existingReceipt.amount.toString());
      if (existingReceipt.hours_worked != null) {
        setHours(Math.floor(existingReceipt.hours_worked).toString());
        const mins = Math.round((existingReceipt.hours_worked - Math.floor(existingReceipt.hours_worked)) * 60);
        setMinutes(mins > 0 ? mins.toString() : "");
      }
      setRideCount(existingReceipt.ride_count?.toString() ?? "");
      setOdo(odometerFrom(existingReceipt));
    }
  }, [isEditing, existingReceipt]);

  const existingH = existingReceipt?.hours_worked != null ? Math.floor(existingReceipt.hours_worked) : 0;
  const existingM = existingReceipt?.hours_worked != null ? Math.round((existingReceipt.hours_worked - Math.floor(existingReceipt.hours_worked)) * 60) : 0;
  const parsedH = parseInt(hours || existingH.toString(), 10);
  const parsedM = parseInt(minutes || existingM.toString(), 10);
  const totalHoursWorked = (isNaN(parsedH) ? 0 : parsedH) + (isNaN(parsedM) ? 0 : parsedM) / 60;
  const hasHours = totalHoursWorked > 0;
  const parsedAmount = parseFloat((amount || existingReceipt?.amount?.toString() || "").replace(",", "."));

  const hourlyRate = useMemo(() => {
    if (hasHours && !isNaN(parsedAmount) && parsedAmount > 0) {
      return parsedAmount / totalHoursWorked;
    }
    return null;
  }, [totalHoursWorked, hasHours, parsedAmount]);

  const canEdit = existingReceipt?.created_at ? isWithinEditWindow(existingReceipt.created_at) : false;
  const isToday = isSameDay(receiptDay, today);
  const isYesterday = isSameDay(receiptDay, yesterday);
  const canGoForward = !isToday;

  const receiptDate = format(receiptDay, "yyyy-MM-dd");
  // Verplicht enkel voor nieuwe dagontvangsten vanaf 1 november 2026.
  const odoRequired = !existingReceipt;
  const odoCheck = checkOdometerState(odo, receiptDate, odoRequired);
  const odoBlocked = !!odoCheck.error || (odoRequired && receiptDate >= "2026-11-01" && !odo.vehicleId);

  const handleSubmit = async () => {
    if (odoBlocked) return;
    const amountValue = parseFloat(amount.replace(",", "."));
    if (isNaN(amountValue) || amountValue <= 0) return;

    const hoursValue = parseInt(hours, 10);
    const minutesValue = parseInt(minutes, 10);
    const totalHours = (isNaN(hoursValue) ? 0 : hoursValue) + (isNaN(minutesValue) ? 0 : minutesValue) / 60;
    const rideCountValue = parseInt(rideCount, 10);

    await upsertMutation.mutateAsync({
      driverId,
      date: receiptDay,
      amount: amountValue,
      hoursWorked: totalHours > 0 ? totalHours : undefined,
      rideCount: !isNaN(rideCountValue) && rideCountValue > 0 ? rideCountValue : undefined,
      existingId: existingReceipt?.id,
      odometerStart: parseKm(odo.start),
      odometerEnd: parseKm(odo.end),
      vehicleId: odo.vehicleId || null,
    });

    if (!existingReceipt) {
      setOdo(emptyOdometer);
      setAmount("");
      setHours("");
      setMinutes("");
      setRideCount("");
    }
    setIsEditing(false);
  };

  const dateLabel = format(receiptDay, "EEEE d MMMM", { locale: nl });
  const showEditForm = !existingReceipt || isEditing;

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Euro className="h-4 w-4" />
          <div className="flex flex-col">
            <span>Dagontvangsten UBER</span>
            <span className="text-xs font-normal text-muted-foreground capitalize">{dateLabel}</span>
          </div>
          {existingReceipt && !isEditing && (
            <div className="ml-auto flex items-center gap-2">
              {canEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => setIsEditing(true)}
                >
                  <Pencil className="h-3 w-3 mr-1" />
                  Wijzigen ({formatCountdown(remainingTime)})
                </Button>
              )}
              <span className="text-xs text-primary flex items-center gap-1">
                <Check className="h-3 w-3" />
                Ingediend
              </span>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Date selector */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => setReceiptDay((d) => subDays(d, 1))}
            aria-label="Vorige dag"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="flex-1 grid grid-cols-2 gap-2">
            <Button
              variant={isToday ? "default" : "outline"}
              size="sm"
              className="h-9"
              onClick={() => setReceiptDay(today)}
            >
              Vandaag
            </Button>
            <Button
              variant={isYesterday ? "default" : "outline"}
              size="sm"
              className="h-9"
              onClick={() => setReceiptDay(yesterday)}
            >
              Gisteren
            </Button>
          </div>

          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                variant={!isToday && !isYesterday ? "default" : "outline"}
                size="icon"
                className="h-9 w-9 shrink-0"
                aria-label="Kies datum"
              >
                <CalendarIcon className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={receiptDay}
                onSelect={(date) => {
                  if (date) {
                    setReceiptDay(date);
                    setCalendarOpen(false);
                  }
                }}
                disabled={(date) => date > today}
                initialFocus
                locale={nl}
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>

          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            disabled={!canGoForward}
            onClick={() => setReceiptDay((d) => addDays(d, 1))}
            aria-label="Volgende dag"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {isLoading || limitLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !canSubmit && !existingReceipt ? (
          <div className="rounded-lg bg-muted/50 px-4 py-6 text-center space-y-2">
            <Ban className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="text-sm font-medium">Maximum bereikt</p>
            <p className="text-xs text-muted-foreground">
              Alle {max} chauffeurs hebben al ingediend voor deze dag.
            </p>
          </div>
        ) : existingReceipt && !isEditing ? (
          <>
            <div className="rounded-lg bg-muted/50 px-4 py-3 space-y-2">
              {existingReceipt.hours_worked != null && existingReceipt.hours_worked > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4" /> Gewerkte tijd</span>
                  <span className="font-medium">{Math.floor(existingReceipt.hours_worked)}u {Math.round((existingReceipt.hours_worked - Math.floor(existingReceipt.hours_worked)) * 60)}min</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-2"><Euro className="h-4 w-4" /> Omzet</span>
                <span className="font-medium">€{existingReceipt.amount.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}</span>
              </div>
              {existingReceipt.ride_count != null && existingReceipt.ride_count > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2"><Car className="h-4 w-4" /> Ritten</span>
                  <span className="font-medium">{existingReceipt.ride_count}</span>
                </div>
              )}
              {hourlyRate !== null && (
                <div className="flex items-center justify-between text-sm border-t border-border pt-2 mt-2">
                  <span className="text-muted-foreground">Omzet per uur</span>
                  <span className="text-primary font-medium">€{hourlyRate.toFixed(2)}/uur</span>
                </div>
              )}
            </div>
            {!canEdit && (
              <p className="text-xs text-muted-foreground text-center">Ingediend — niet meer bewerkbaar</p>
            )}
          </>
        ) : (
          <>
            <div className="space-y-2">
              <Label>Gewerkte tijd</Label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input type="number" inputMode="numeric" placeholder="0" value={hours} onChange={(e) => setHours(e.target.value)} className="pl-10" min="0" max="24" />
                </div>
                <span className="text-sm text-muted-foreground">u</span>
                <div className="relative flex-1">
                  <Input type="number" inputMode="numeric" placeholder="0" value={minutes} onChange={(e) => setMinutes(e.target.value)} min="0" max="59" />
                </div>
                <span className="text-sm text-muted-foreground">min</span>
              </div>
            </div>

            <OdometerFields value={odo} onChange={setOdo} date={receiptDate} driverId={driverId} required={odoRequired} />

            <div className="space-y-2">
              <Label htmlFor="amount">Omzet voor deze dag</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                <Input id="amount" type="text" inputMode="decimal" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} className="pl-8" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rideCount">Aantal ritten</Label>
              <div className="relative">
                <Car className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input id="rideCount" type="number" inputMode="numeric" placeholder="0" value={rideCount} onChange={(e) => setRideCount(e.target.value)} className="pl-10" min="0" />
              </div>
            </div>

            {hourlyRate !== null && (
              <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm font-medium text-foreground flex items-center justify-between">
                <span>Omzet per uur</span>
                <span className="text-primary">€{hourlyRate.toFixed(2)}/uur</span>
              </div>
            )}

            <div className="flex gap-2">
              {isEditing && (
                <Button variant="outline" onClick={() => setIsEditing(false)} className="flex-1">
                  Annuleren
                </Button>
              )}
              <Button onClick={handleSubmit} disabled={upsertMutation.isPending || !amount || odoBlocked} className="flex-1">
                {upsertMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Opslaan...</>
                ) : isEditing ? (
                  "Bijwerken"
                ) : (
                  "Opslaan"
                )}
              </Button>
            </div>

            {isEditing && remainingTime > 0 && (
              <p className="text-xs text-muted-foreground text-center">
                Nog {formatCountdown(remainingTime)} om te wijzigen
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
