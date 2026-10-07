import { useUpdateBlocker, APP_VERSION } from "@/lib/updateBlockers";
import { useState, useMemo, useEffect } from "react";
import { getCurrentFix } from "@/lib/geoPosition";
import { flushStoredTrack } from "@/hooks/useRideTrack";
import { ActualRideFields, type GpsResult } from "@/components/driver/ActualRideFields";
import { decideDistance, formatKmInput } from "@/lib/distanceDecision";
import { liveRouteDistanceKm } from "@/lib/liveRouteDistance";
import { useTranslation } from "react-i18next";
import { Banknote, QrCode, CreditCard, MapPin, Clock, Check, AlertTriangle, Copy } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import type { DriverRide } from "@/hooks/useDriverRides";

type PaymentMethod = "cash" | "qr" | "card";
const DISCOUNT_OPTIONS = [5, 10, 15, 20, 25];

interface RideCompletionSheetProps {
  ride: (DriverRide & { payment_status?: string | null; payment_method?: string | null }) | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: "complete" | "prepay";
}

const PaymentReferenceBlock = ({ rideId, finalPrice }: { rideId: string; finalPrice: string }) => {
  const { t } = useTranslation("driver");
  const reference = useMemo(() => {
    const shortId = rideId.slice(-6).toUpperCase();
    const formatted = Number(finalPrice).toFixed(2);
    return `FRADES-${shortId}-€${formatted}`;
  }, [rideId, finalPrice]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(reference);
    toast.success(t("completion.referenceCopied", "Mededeling gekopieerd"));
  };

  return (
    <div className="rounded-lg border-2 border-dashed border-primary/50 bg-primary/5 p-4 text-center space-y-2">
      <p className="text-xs font-medium text-muted-foreground">{t("completion.paymentReference", "Betalingsmededeling")}</p>
      <p className="text-lg font-bold font-mono tracking-wide text-foreground">{reference}</p>
      <Button variant="outline" size="sm" className="gap-2" onClick={handleCopy}>
        <Copy className="w-4 h-4" />
        {t("completion.copyReference", "Kopieer")}
      </Button>
    </div>
  );
};

export const RideCompletionSheet = ({ ride, open, onOpenChange, mode = "complete" }: RideCompletionSheetProps) => {
  const isPrepay = mode === "prepay";
  useUpdateBlocker(`completion-sheet-${ride?.id ?? ""}`, open);
  const { t } = useTranslation("driver");
  const queryClient = useQueryClient();
  const [finalPrice, setFinalPrice] = useState<string>("");
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showZeroConfirm, setShowZeroConfirm] = useState(false);
  const [activeDiscount, setActiveDiscount] = useState<number | null>(null);

  // Werkelijke rit-gegevens (enkel bij afronden)
  const [gps, setGps] = useState<GpsResult | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [manualKm, setManualKm] = useState("");
  const [routeKm, setRouteKm] = useState<number | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [manualStart, setManualStart] = useState("");
  const [manualEnd, setManualEnd] = useState("");

  const basePrice = ride?.price ?? 0;

  const startedAt = ride?.started_at ? new Date(ride.started_at) : null;
  const needsTimes = !isPrepay && !!ride && (!startedAt || Date.now() - startedAt.getTime() > 3 * 3600_000);
  const needsStart = needsTimes && !startedAt;
  const needsManualKm = !isPrepay && !gpsLoading && !(gps?.valid);

  useEffect(() => {
    if (!open || !ride || isPrepay) return;
    let cancelled = false;
    setGpsLoading(true);
    (async () => {
      await flushStoredTrack(ride.id);
      const { data, error } = await supabase.rpc("ride_gps_distance", { p_ride_id: ride.id });
      if (cancelled) return;
      const g = error ? { km: 0, valid: false, reason: "GPS-gegevens niet beschikbaar", points: 0 } : (data as unknown as GpsResult);
      setGps(g);
      setGpsLoading(false);
      if (g.valid) return;
      // Fallback: geplande routeafstand, anders live MapKit-route
      setRouteLoading(true);
      let km: number | null = ride.estimated_distance_km && ride.estimated_distance_km > 0 ? Number(ride.estimated_distance_km) : null;
      if (km == null) {
        const { data: c } = await supabase.from("rides")
          .select("pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, actual_start_lat, actual_start_lng")
          .eq("id", ride.id).maybeSingle();
        if (c?.pickup_lat != null && c.pickup_lng != null && c.dropoff_lat != null && c.dropoff_lng != null) {
          km = await liveRouteDistanceKm({ lat: Number(c.pickup_lat), lng: Number(c.pickup_lng) }, { lat: Number(c.dropoff_lat), lng: Number(c.dropoff_lng) });
        } else if (c?.actual_start_lat != null && c.actual_start_lng != null) {
          const fix = await getCurrentFix(10_000);
          km = await liveRouteDistanceKm({ lat: Number(c.actual_start_lat), lng: Number(c.actual_start_lng) }, fix);
        }
      }
      if (cancelled) return;
      setRouteKm(km);
      if (km != null) setManualKm((prev) => prev || formatKmInput(km!));
      setRouteLoading(false);
    })();
    return () => { cancelled = true; };
  }, [open, ride, isPrepay]);

  // Initialize price when ride changes
  const initPrice = ride?.price?.toFixed(2) ?? "0.00";
  if (ride && finalPrice === "") {
    setFinalPrice(initPrice);
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setFinalPrice("");
      setSelectedPayment(null);
      setActiveDiscount(null);
      setGps(null);
      setRouteKm(null);
      setManualKm("");
      setManualStart("");
      setManualEnd("");
    }
    onOpenChange(newOpen);
  };

  const applyDiscount = (percent: number) => {
    if (activeDiscount === percent) {
      setFinalPrice(basePrice.toFixed(2));
      setActiveDiscount(null);
    } else {
      const discounted = basePrice * (1 - percent / 100);
      setFinalPrice(discounted.toFixed(2));
      setActiveDiscount(percent);
    }
  };

  const handlePriceChange = (value: string) => {
    setFinalPrice(value);
    setActiveDiscount(null);
  };

  // Validatie werkelijke gegevens
  const distanceDecision = decideDistance({ gps, routeKm, enteredKm: manualKm });
  const kmError = needsManualKm && !routeLoading && "error" in distanceDecision ? distanceDecision.error : null;
  const startDate = needsStart ? (manualStart ? new Date(manualStart) : null) : startedAt;
  const endDate = needsTimes ? (manualEnd ? new Date(manualEnd) : null) : null;
  let timeError: string | null = null;
  if (needsTimes) {
    if (needsStart && !startDate) timeError = "Vul de vertrektijd in";
    else if (!endDate) timeError = "Vul de aankomsttijd in";
    else if (startDate && startDate.getTime() >= endDate.getTime()) timeError = "Vertrektijd moet vóór aankomsttijd liggen";
    else if (endDate.getTime() > Date.now()) timeError = "Aankomsttijd mag niet in de toekomst liggen";
  }
  const lateWarning = !!endDate && Date.now() - endDate.getTime() > 4 * 24 * 3600_000;
  const actualInvalid = !isPrepay && (gpsLoading || !!kmError || !!timeError);

  const doSubmit = async () => {
    if (!ride) return;
    if (!selectedPayment) {
      toast.error(t("completion.noPaymentMethod"));
      return;
    }
    if (actualInvalid) {
      toast.error(timeError || kmError || "Even geduld, GPS-gegevens worden geladen");
      return;
    }

    const price = parseFloat(finalPrice) || 0;
    if (price === 0 && !showZeroConfirm) {
      setShowZeroConfirm(true);
      return;
    }

    setSubmitting(true);
    try {
      const paymentMethodMap: Record<PaymentMethod, string> = {
        cash: "cash",
        qr: "stripe",
        card: "stripe",
      };

      const updatePayload: Record<string, unknown> = {
        price,
        payment_method: paymentMethodMap[selectedPayment] as "cash" | "stripe",
        payment_status: "paid",
        client_version: APP_VERSION,
      };
      if (!isPrepay) {
        updatePayload.status = "completed";
        if (needsTimes) {
          if (needsStart && startDate) updatePayload.started_at = startDate.toISOString();
          updatePayload.completed_at = endDate!.toISOString();
          updatePayload.time_source = "manual";
        } else {
          updatePayload.completed_at = new Date().toISOString();
          updatePayload.time_source = "app";
        }
        if ("km" in distanceDecision) {
          updatePayload.actual_distance_km = distanceDecision.km;
          updatePayload.distance_source = distanceDecision.source;
        }
        // Werkelijke aankomstpositie (enkel als de rit nu afgerond wordt, niet bij vergeten ritten)
        if (!needsTimes) {
          const fix = await getCurrentFix(10_000);
          if (fix) {
            updatePayload.actual_end_lat = fix.lat;
            updatePayload.actual_end_lng = fix.lng;
          } else {
            toast.warning("GPS niet beschikbaar", { description: "Aankomstpositie niet opgeslagen." });
          }
        }
      }

      const { error } = await supabase
        .from("rides")
        .update(updatePayload)
        .eq("id", ride.id);

      if (error) throw error;

      toast.success(isPrepay ? t("completion.prepaySuccess", "Betaling geregistreerd") : t("completion.success"));
      queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
      queryClient.invalidateQueries({ queryKey: ["driver-rides-week"] });
      queryClient.invalidateQueries({ queryKey: ["driver-active-track-ride"] });
      handleOpenChange(false);
    } catch (err) {
      console.error("Completion error:", err);
      toast.error(isPrepay ? "Fout bij registreren betaling" : "Fout bij afronden rit");
    } finally {
      setSubmitting(false);
    }
  };

  const paymentOptions: { key: PaymentMethod; icon: typeof Banknote; label: string; color: string }[] = [
    { key: "cash", icon: Banknote, label: t("completion.cash"), color: "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
    { key: "qr", icon: QrCode, label: t("completion.qr"), color: "border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-400" },
    { key: "card", icon: CreditCard, label: t("completion.card"), color: "border-purple-500 bg-purple-500/10 text-purple-700 dark:text-purple-400" },
  ];

  return (
    <>
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent side="bottom" className="h-[95vh] rounded-t-2xl flex flex-col">
          <SheetHeader className="pb-2">
            <SheetTitle className="flex items-center gap-2">
              <Check className="w-5 h-5 text-primary" />
              {isPrepay ? t("completion.prepayTitle", "Betaling ontvangen") : t("completion.title")}
            </SheetTitle>
          </SheetHeader>

          {ride && (
            <div className="flex-1 overflow-y-auto space-y-6 pb-4">
              {/* Ride Summary */}
              <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-2">
                <div className="flex items-start gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                  <p className="text-sm text-foreground">{ride.pickup_location}</p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  <p className="text-sm text-foreground">{ride.dropoff_location}</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {format(new Date(ride.pickup_time), "HH:mm")}
                  </span>
                  {ride.customer_name && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {ride.customer_name}
                    </span>
                  )}
                </div>
              </div>

              {/* Editable Price */}
              <div className="text-center space-y-3">
                <p className="text-sm font-medium text-muted-foreground">{t("completion.adjustPrice")}</p>
                <div className="relative inline-flex items-center">
                  <span className="absolute left-4 text-3xl font-bold text-foreground">€</span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={finalPrice}
                    onChange={(e) => handlePriceChange(e.target.value)}
                    className="text-3xl font-bold text-center h-16 w-48 pl-10 pr-4 border-2"
                  />
                </div>
                {/* Discount shortcuts */}
                <div className="flex justify-center gap-2 flex-wrap">
                  {DISCOUNT_OPTIONS.map((pct) => (
                    <Button
                      key={pct}
                      variant={activeDiscount === pct ? "default" : "outline"}
                      size="sm"
                      className="text-xs px-3 h-8 rounded-full"
                      onClick={() => applyDiscount(pct)}
                    >
                      -{pct}%
                    </Button>
                  ))}
                </div>
              </div>

              {/* Werkelijke afstand en tijden (enkel bij afronden) */}
              {!isPrepay && (
                <ActualRideFields
                  gps={gps}
                  gpsLoading={gpsLoading}
                  manualKm={manualKm}
                  onManualKm={setManualKm}
                  kmError={kmError}
                  routeKm={routeKm}
                  routeLoading={routeLoading}
                  needsTimes={needsTimes}
                  needsStart={needsStart}
                  manualStart={manualStart}
                  onManualStart={setManualStart}
                  manualEnd={manualEnd}
                  onManualEnd={setManualEnd}
                  timeError={timeError}
                  lateWarning={lateWarning}
                />
              )}

              {/* Payment Methods */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground text-center">{t("completion.selectPayment")}</p>
                <div className="grid grid-cols-3 gap-3">
                  {paymentOptions.map(({ key, icon: Icon, label, color }) => (
                    <button
                      key={key}
                      onClick={() => setSelectedPayment(key)}
                      className={cn(
                        "flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-4 h-24 transition-all",
                        selectedPayment === key
                          ? cn(color, "ring-2 ring-offset-2 ring-primary scale-[1.02]")
                          : "border-border bg-background hover:bg-muted/50"
                      )}
                    >
                      <Icon className="w-7 h-7" />
                      <span className="text-xs font-medium">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Reference */}
              {ride && (selectedPayment === "qr" || selectedPayment === "card") && (
                <PaymentReferenceBlock rideId={ride.id} finalPrice={finalPrice} />
              )}

              {/* Status Flow */}
              <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                <span className="text-foreground font-medium">{t("completion.statusScheduled")}</span>
                <span>→</span>
                <span className="text-foreground font-medium">{t("completion.statusEnRoute")}</span>
                <span>→</span>
                <span className="text-primary font-bold">{t("completion.statusCompleted")}</span>
                <span>→</span>
                <span className="text-muted-foreground">{t("completion.statusPaid")}</span>
              </div>
            </div>
          )}

          {/* Confirm Button */}
          <div className="pt-4 border-t border-border">
            <Button
              onClick={doSubmit}
              disabled={submitting || !selectedPayment || actualInvalid}
              className="w-full h-14 text-lg font-semibold"
              variant="taxi"
            >
              {submitting ? "..." : isPrepay ? t("completion.prepayConfirm", "Betaling bevestigen") : t("completion.confirm")}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Zero Price Confirmation */}
      <AlertDialog open={showZeroConfirm} onOpenChange={setShowZeroConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-warning" />
              {t("completion.zeroPriceWarning")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("completion.zeroPriceWarning")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("quickBook.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setShowZeroConfirm(false); doSubmit(); }}>
              {t("completion.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
