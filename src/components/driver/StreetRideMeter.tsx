import { useState } from "react";
import { Car, Play, Square, X, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useStreetRide } from "@/hooks/useStreetRide";
import { ActualRideFields, type GpsResult } from "@/components/driver/ActualRideFields";
import { decideDistance, formatKmInput } from "@/lib/distanceDecision";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const formatTime = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

export const StreetRideMeter = () => {
  const { t } = useTranslation("driver");
  const {
    isActive,
    elapsedSeconds,
    basePrice,
    timeCost,
    surchargePercent,
    totalPrice,
    startRide,
    stopRide,
    cancelRide,
    getGpsDistance,
    getRouteDistance,
    isSaving,
  } = useStreetRide();

  const [showStopDialog, setShowStopDialog] = useState(false);
  const [pickupLocation, setPickupLocation] = useState("");
  const [dropoffLocation, setDropoffLocation] = useState("");
  const [gps, setGps] = useState<GpsResult | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [manualKm, setManualKm] = useState("");

  const [routeKm, setRouteKm] = useState<number | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const needsManualKm = !gpsLoading && !gps?.valid;
  const decision = decideDistance({ gps, routeKm, enteredKm: manualKm });
  const kmError = needsManualKm && !routeLoading && "error" in decision ? decision.error : null;

  const handleStop = async () => {
    setShowStopDialog(true);
    setGps(null);
    setRouteKm(null);
    setManualKm("");
    setGpsLoading(true);
    const g = await getGpsDistance();
    setGps(g);
    setGpsLoading(false);
    if (g?.valid) return;
    setRouteLoading(true);
    const km = await getRouteDistance();
    setRouteKm(km);
    if (km != null) setManualKm((prev) => prev || formatKmInput(km));
    setRouteLoading(false);
  };

  const handleConfirmStop = () => {
    if (gpsLoading || routeLoading || kmError || !("km" in decision)) return;
    stopRide({
      pickupLocation: pickupLocation || undefined,
      dropoffLocation: dropoffLocation || undefined,
      distanceKm: decision.km,
      distanceSource: decision.source,
    });
    setShowStopDialog(false);
    setPickupLocation("");
    setDropoffLocation("");
  };

  const surchargeAmount = (basePrice + timeCost) * (surchargePercent / 100);

  return (
    <>
      <Card className={isActive ? "border-primary bg-primary/5" : ""}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Car className="w-4 h-4" />
            {t("streetRide.title", "Straatrit")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!isActive ? (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Houd de app open tijdens de rit voor correcte kilometers.</p>
              <p className="text-sm text-muted-foreground">
                {t("streetRide.description", "Start een rit voor klanten zonder boeking")}
              </p>
              <Button onClick={startRide} className="w-full gap-2" variant="taxi">
                <Play className="w-4 h-4" />
                {t("streetRide.start", "Start Straatrit")}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Timer Display */}
              <div className="text-center py-4 bg-secondary rounded-lg">
                <div className="text-4xl font-mono font-bold text-primary">
                  {formatTime(elapsedSeconds)}
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t("streetRide.basePrice", "Startprijs")}</span>
                  <span className="font-medium">€{basePrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t("streetRide.timeCost", "Tijd")}</span>
                  <span className="font-medium">€{timeCost.toFixed(2)}</span>
                </div>
                {surchargePercent > 0 && (
                  <div className="flex justify-between text-warning">
                    <span>{t("streetRide.surcharge", "Toeslag")} ({surchargePercent}%)</span>
                    <span className="font-medium">€{surchargeAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t pt-2 flex justify-between">
                  <span className="font-semibold">{t("streetRide.total", "TOTAAL")}</span>
                  <span className="text-xl font-bold text-primary">€{totalPrice.toFixed(2)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={cancelRide}
                  className="gap-2"
                  disabled={isSaving}
                >
                  <X className="w-4 h-4" />
                  {t("streetRide.cancel", "Annuleer")}
                </Button>
                <Button
                  onClick={handleStop}
                  className="gap-2"
                  variant="taxi"
                  disabled={isSaving}
                >
                  <Square className="w-4 h-4" />
                  {t("streetRide.stop", "Stop & Afreken")}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stop Dialog */}
      <Dialog open={showStopDialog} onOpenChange={setShowStopDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("streetRide.completeTitle", "Rit Afronden")}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="text-center py-4 bg-secondary rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("streetRide.finalPrice", "Eindprijs")}
              </p>
              <p className="text-3xl font-bold text-primary">€{totalPrice.toFixed(2)}</p>
            </div>

            <ActualRideFields
              gps={gps}
              gpsLoading={gpsLoading}
              manualKm={manualKm}
              onManualKm={setManualKm}
              kmError={kmError}
              routeKm={routeKm}
              routeLoading={routeLoading}
            />

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="w-3 h-3" />
                  {t("streetRide.pickupOptional", "Ophaallocatie (optioneel)")}
                </label>
                <Input
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder={t("streetRide.pickupPlaceholder", "Bijv. Korenmarkt, Gent")}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="w-3 h-3" />
                  {t("streetRide.dropoffOptional", "Bestemming (optioneel)")}
                </label>
                <Input
                  value={dropoffLocation}
                  onChange={(e) => setDropoffLocation(e.target.value)}
                  placeholder={t("streetRide.dropoffPlaceholder", "Bijv. Sint-Pietersstation")}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowStopDialog(false)}>
              {t("common.cancel", "Annuleren")}
            </Button>
            <Button onClick={handleConfirmStop} variant="taxi" disabled={isSaving || gpsLoading || !!kmError}>
              {t("streetRide.confirm", "Bevestig & Opslaan")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
