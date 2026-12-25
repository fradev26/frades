import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState, useMemo, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Phone, User, MessageSquare, Users, MapPin, Loader2, AlertTriangle, Clock, Route, Navigation, LocateFixed, Zap, ChevronDown, ChevronUp, Euro } from "lucide-react";
import { format, addMinutes } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { COMPANY_ADDRESS, COMPANY_ADDRESS_LINE } from "@/lib/companyAddress";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";
import { supabase } from "@/integrations/supabase/client";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";
import { useRouteCalculation } from "@/hooks/useRouteCalculation";
import { useMapKitToken } from "@/hooks/useMapKitToken";
import { useServerPriceCalculation, formatPrice } from "@/hooks/useServerPriceCalculation";
import { useDriverRides } from "@/hooks/useDriverRides";
import { useConflictDetection, ConflictResult } from "@/hooks/useConflictDetection";
import { useActiveHubLocations } from "@/hooks/useHubLocations";

type AddressTarget = "pickup" | "dropoff";

interface QuickBookRideSheetProps {
  driver: CurrentDriverData;
}

export const QuickBookRideSheet = ({ driver }: QuickBookRideSheetProps) => {
  const { t } = useTranslation("driver");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  useUpdateBlocker("quick-book", open);
  const [submitting, setSubmitting] = useState(false);
  const [locatingFor, setLocatingFor] = useState<AddressTarget | null>(null);
  const [quickPickup, setQuickPickup] = useState(false);
  const [extendedMode, setExtendedMode] = useState(false);
  const [manualPrice, setManualPrice] = useState<string>("");

  // Hub locations
  const { data: hubLocations = [] } = useActiveHubLocations();

  // Form state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupLat, setPickupLat] = useState<number | null>(null);
  const [pickupLng, setPickupLng] = useState<number | null>(null);
  const [dropoffAddress, setDropoffAddress] = useState("");
  const [dropoffLat, setDropoffLat] = useState<number | null>(null);
  const [dropoffLng, setDropoffLng] = useState<number | null>(null);
  const [pickupDate, setPickupDate] = useState<Date>(addMinutes(new Date(), 30));
  const [pickupTime, setPickupTime] = useState(format(addMinutes(new Date(), 30), "HH:mm"));
  const [passengers, setPassengers] = useState(1);
  const [notes, setNotes] = useState("");

  // Conflict state
  const [conflictResult, setConflictResult] = useState<ConflictResult | null>(null);
  const [checkingConflict, setCheckingConflict] = useState(false);

  // MapKit token for route calculation
  const { data: mapkitToken } = useMapKitToken();

  // --- Location shortcut helpers ---
  const setAddressFields = useCallback((target: AddressTarget, address: string, lat: number, lng: number) => {
    if (target === "pickup") {
      setPickupAddress(address);
      setPickupLat(lat);
      setPickupLng(lng);
    } else {
      setDropoffAddress(address);
      setDropoffLat(lat);
      setDropoffLng(lng);
    }
  }, []);

  const handleUseMyLocation = useCallback((target: AddressTarget) => {
    if (!navigator.geolocation) {
      toast.error("Geolocatie niet beschikbaar");
      return;
    }
    setLocatingFor(target);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const mk = (window as unknown as Record<string, unknown>).mapkit as { Geocoder?: new (opts: { language: string }) => { reverseLookup: (coord: unknown, cb: (err: unknown, data: { results?: Array<{ formattedAddress?: string }> }) => void) => void }; Coordinate?: new (lat: number, lng: number) => unknown } | undefined;
          if (mk?.Geocoder && mk?.Coordinate) {
            const geocoder = new mk.Geocoder({ language: "nl" });
            geocoder.reverseLookup(
              new mk.Coordinate(latitude, longitude),
              (_error: unknown, data: { results?: Array<{ formattedAddress?: string }> }) => {
                const address = data?.results?.[0]?.formattedAddress || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
                setAddressFields(target, address, latitude, longitude);
                setLocatingFor(null);
              }
            );
          } else {
            setAddressFields(target, `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, latitude, longitude);
            setLocatingFor(null);
          }
        } catch {
          setAddressFields(target, `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, latitude, longitude);
          setLocatingFor(null);
        }
      },
      () => {
        toast.error("Kan locatie niet ophalen");
        setLocatingFor(null);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [setAddressFields]);

  const handleUseHub = useCallback((target: AddressTarget, hub: { name: string; lat: number; lng: number }) => {
    setAddressFields(target, hub.name, hub.lat, hub.lng);
  }, [setAddressFields]);

  // Route calculation
  const pickupCoords = useMemo(
    () => (pickupLat && pickupLng ? { lat: pickupLat, lng: pickupLng } : null),
    [pickupLat, pickupLng]
  );
  const dropoffCoords = useMemo(
    () => (dropoffLat && dropoffLng ? { lat: dropoffLat, lng: dropoffLng } : null),
    [dropoffLat, dropoffLng]
  );

  const { route, isLoading: routeLoading } = useRouteCalculation({
    pickup: pickupCoords,
    dropoff: dropoffCoords,
    mapkitToken: mapkitToken || null,
  });

  // Build pickup datetime
  const pickupDateTime = useMemo(() => {
    const [hours, minutes] = pickupTime.split(":").map(Number);
    const dt = new Date(pickupDate);
    dt.setHours(hours, minutes, 0, 0);
    return dt;
  }, [pickupDate, pickupTime]);

  // Server price calculation
  const priceParams = useMemo(() => {
    if (!route || !pickupDateTime) return null;
    return {
      mode: "route" as const,
      distanceKm: route.distance_km,
      durationMin: route.duration_minutes,
      pickupTime: pickupDateTime,
      pickupAddress,
      destinationAddress: dropoffAddress,
      pickupLat: pickupLat ?? undefined,
      pickupLng: pickupLng ?? undefined,
    };
  }, [route, pickupDateTime, pickupAddress, dropoffAddress, pickupLat, pickupLng]);

  const { data: priceData, isLoading: priceLoading } = useServerPriceCalculation(priceParams);

  // Existing rides for conflict detection
  const { rides: existingRides } = useDriverRides();
  const { checkConflictBetweenRides } = useConflictDetection();

  // Conflict detection when route + time are available
  useEffect(() => {
    if (!route || !pickupDateTime || !driver.vehicle_id || existingRides.length === 0) {
      setConflictResult(null);
      return;
    }

    const checkConflicts = async () => {
      setCheckingConflict(true);
      try {
        // Build the new ride object
        const newRide = {
          id: "new-ride",
          pickup_time: pickupDateTime.toISOString(),
          estimated_duration_minutes: route.duration_minutes,
          pickup_lat: pickupLat,
          pickup_lng: pickupLng,
          dropoff_lat: dropoffLat,
          dropoff_lng: dropoffLng,
          pickup_location: pickupAddress,
          dropoff_location: dropoffAddress,
          vehicle_id: driver.vehicle_id,
        };

        // Filter non-cancelled rides for the same vehicle, sorted by time
        const vehicleRides = existingRides
          .filter(r => r.status !== "cancelled" && r.status !== "completed")
          .map(r => ({
            id: r.id,
            pickup_time: r.pickup_time,
            estimated_duration_minutes: r.estimated_duration_minutes,
            pickup_lat: null as number | null,
            pickup_lng: null as number | null,
            dropoff_lat: null as number | null,
            dropoff_lng: null as number | null,
            pickup_location: r.pickup_location,
            dropoff_location: r.dropoff_location,
            vehicle_id: driver.vehicle_id,
          }))
          .sort((a, b) => new Date(a.pickup_time).getTime() - new Date(b.pickup_time).getTime());

        // Find the ride just before and just after our new ride
        const newTime = pickupDateTime.getTime();
        let worstConflict: ConflictResult | null = null;

        for (const existingRide of vehicleRides) {
          const existingTime = new Date(existingRide.pickup_time).getTime();

          if (existingTime <= newTime) {
            // Existing ride is before new ride — check if existing ride ends in time
            const result = await checkConflictBetweenRides(existingRide, newRide);
            if (result && result.hasConflict) {
              worstConflict = result;
            }
          } else {
            // Existing ride is after new ride — check if new ride ends in time
            const result = await checkConflictBetweenRides(newRide, existingRide);
            if (result && result.hasConflict) {
              worstConflict = result;
            }
            break; // Only check the next ride
          }
        }

        setConflictResult(worstConflict);
      } catch (err) {
        console.error("Conflict detection error:", err);
      } finally {
        setCheckingConflict(false);
      }
    };

    const timer = setTimeout(checkConflicts, 500);
    return () => clearTimeout(timer);
  }, [route, pickupDateTime, existingRides, driver.vehicle_id, pickupLat, pickupLng, dropoffLat, dropoffLng, pickupAddress, dropoffAddress, checkConflictBetweenRides]);

  const handleQuickPickup = useCallback(() => {
    setQuickPickup(true);
    setCustomerName("");
    setCustomerPhone("");
    const now = new Date();
    setPickupTime(format(now, "HH:mm"));
    setPickupDate(now);
    handleUseMyLocation("pickup");
  }, [handleUseMyLocation]);

  const resetForm = () => {
    setQuickPickup(false);
    setExtendedMode(false);
    setManualPrice("");
    setCustomerName("");
    setCustomerPhone("");
    setPickupAddress("");
    setPickupLat(null);
    setPickupLng(null);
    setDropoffAddress("");
    setDropoffLat(null);
    setDropoffLng(null);
    setPickupDate(addMinutes(new Date(), 30));
    setPickupTime(format(addMinutes(new Date(), 30), "HH:mm"));
    setPassengers(1);
    setNotes("");
    setConflictResult(null);
  };

  const handleSubmit = async () => {
    if (!pickupAddress) {
      toast.error(t("quickBook.errorPickup"));
      return;
    }
    if (!dropoffAddress) {
      toast.error(t("quickBook.errorDropoff"));
      return;
    }

    setSubmitting(true);
    try {
      const customerEmail = `walk-in-${Date.now()}@frades.be`;

      const { data, error } = await supabase.functions.invoke("create-direct-ride", {
        body: {
          pickupAddress,
          destinationAddress: dropoffAddress,
          pickupTime: pickupDateTime.toISOString(),
          pickupLat,
          pickupLng,
          dropoffLat,
          dropoffLng,
          bookingMode: "destination",
          hourlyDuration: null,
          vehicleId: driver.vehicle_id,
          bookingDriverId: driver.id,
          price: manualPrice ? parseFloat(manualPrice) : (priceData?.totalPrice ?? 0),
          estimatedDistanceKm: route?.distance_km ?? null,
          estimatedDurationMinutes: route?.duration_minutes ?? null,
          stops: null,
          customerEmail,
          customerPhone: customerPhone || "",
          customerName: customerName || "",
          walletAmountToUse: 0,
          paymentMethod: "cash",
          notes: notes
            ? `[${passengers}p] ${notes}`
            : `[${passengers}p]`,
        },
      });

      if (error) throw error;

      toast.success(t("quickBook.success"));
      queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
      resetForm();
      setOpen(false);
    } catch (err) {
      console.error("Quick book error:", err);
      toast.error(t("quickBook.error"));
    } finally {
      setSubmitting(false);
    }
  };

  const isCalculating = routeLoading || priceLoading;
  const hasRoute = !!route;
  const hasPrice = !!priceData;

  // Find the conflicting ride time for display
  const conflictingRideTime = useMemo(() => {
    if (!conflictResult) return null;
    const conflictRideId = conflictResult.rideBId === "new-ride" 
      ? conflictResult.rideAId 
      : conflictResult.rideBId;
    const ride = existingRides.find(r => r.id === conflictRideId);
    if (ride) {
      return format(new Date(ride.pickup_time), "HH:mm");
    }
    return format(conflictResult.requiredArrival, "HH:mm");
  }, [conflictResult, existingRides]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div className="fixed left-4 z-40 bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)] md:bottom-6">
          <Button
            variant="taxi"
            className="h-14 w-14 rounded-full shadow-xl flex items-center justify-center"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-none w-screen h-[100dvh] sm:max-w-none sm:rounded-none p-0 gap-0 border-0 flex flex-col">
        <div className="sticky top-0 z-10 bg-background border-b px-4 py-3 pt-safe">
          <DialogTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            {t("quickBook.title")}
          </DialogTitle>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Quick Pickup */}
          <Button
            type="button"
            variant={quickPickup ? "default" : "outline"}
            className="w-full gap-2"
            disabled={locatingFor === "pickup"}
            onClick={handleQuickPickup}
          >
            {locatingFor === "pickup" && quickPickup ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            {t("quickBook.quickPickup")}
          </Button>

          {/* Customer info — hidden in quick pickup mode */}
          {!quickPickup && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1">
                  <User className="w-3 h-3" />
                  {t("quickBook.customerName")}
                </Label>
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t("quickBook.customerNamePlaceholder")}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  {t("quickBook.phone")}
                </Label>
                <Input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+32..."
                />
              </div>
            </div>
          )}

          {/* Addresses */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("quickBook.pickup")}</Label>
              <AddressAutocomplete
                value={pickupAddress}
                onChange={setPickupAddress}
                onSelect={(addr, lat, lng) => {
                  setPickupAddress(addr);
                  setPickupLat(lat ?? null);
                  setPickupLng(lng ?? null);
                }}
                variant="pickup"
                placeholder={t("quickBook.pickupPlaceholder")}
              />
              <div className="flex gap-1.5 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs gap-1"
                  disabled={locatingFor === "pickup"}
                  onClick={() => handleUseMyLocation("pickup")}
                >
                  {locatingFor === "pickup" ? <Loader2 className="h-3 w-3 animate-spin" /> : <LocateFixed className="h-3 w-3" />}
                  Mijn locatie
                </Button>
                {/* Bewust geen hub_location: hubs bepalen ook de klantprijs */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs gap-1"
                  onClick={() => setAddressFields("pickup", COMPANY_ADDRESS_LINE, COMPANY_ADDRESS.latitude, COMPANY_ADDRESS.longitude)}
                >
                  <MapPin className="h-3 w-3" />
                  {COMPANY_ADDRESS.street}
                </Button>
                {hubLocations.map(hub => (
                  <Button
                    key={hub.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs gap-1"
                    onClick={() => handleUseHub("pickup", hub)}
                  >
                    <Navigation className="h-3 w-3" />
                    {hub.name}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("quickBook.dropoff")}</Label>
              <AddressAutocomplete
                value={dropoffAddress}
                onChange={setDropoffAddress}
                onSelect={(addr, lat, lng) => {
                  setDropoffAddress(addr);
                  setDropoffLat(lat ?? null);
                  setDropoffLng(lng ?? null);
                }}
                variant="destination"
                placeholder={t("quickBook.dropoffPlaceholder")}
              />
              <div className="flex gap-1.5 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs gap-1"
                  disabled={locatingFor === "dropoff"}
                  onClick={() => handleUseMyLocation("dropoff")}
                >
                  {locatingFor === "dropoff" ? <Loader2 className="h-3 w-3 animate-spin" /> : <LocateFixed className="h-3 w-3" />}
                  Mijn locatie
                </Button>
                {hubLocations.map(hub => (
                  <Button
                    key={hub.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs gap-1"
                    onClick={() => handleUseHub("dropoff", hub)}
                  >
                    <Navigation className="h-3 w-3" />
                    {hub.name}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Route & Price Info Card */}
          {(hasRoute || isCalculating) && (
            <div className="rounded-lg border border-border bg-muted/50 p-3 space-y-2">
              {isCalculating ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("quickBook.calculatingPrice")}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Route className="w-4 h-4" />
                      <span>{route!.distance_km.toFixed(1).replace(".", ",")} km</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span>{route!.duration_minutes} min</span>
                    </div>
                  </div>
                  {hasPrice && (
                    <div className="flex items-center gap-1.5 text-base font-semibold">
                      <span>{formatPrice(priceData!.totalPrice)}</span>
                      <span className="text-xs font-normal text-muted-foreground">incl. BTW</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Editable Price Field */}
          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1">
              <Euro className="w-3 h-3" />
              {t("quickBook.ridePrice")}
            </Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={manualPrice || (priceData ? priceData.totalPrice.toFixed(2) : "")}
              onChange={(e) => setManualPrice(e.target.value)}
              placeholder={priceLoading ? t("quickBook.calculatingPrice") : "0.00"}
              className="text-lg font-semibold"
            />
          </div>

          {/* Conflict Warning */}
          {conflictResult && conflictResult.hasConflict && (
            <Alert variant="destructive" className="border-orange-500/50 bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-200 [&>svg]:text-orange-600">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-sm">
                <p className="font-medium">
                  {t("quickBook.conflictWarning", { time: conflictingRideTime })}
                </p>
                <p className="text-xs mt-0.5 opacity-80">
                  {t("quickBook.conflictMargin", { minutes: Math.abs(conflictResult.gapMinutes) })}
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Extended Mode Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full gap-2 text-muted-foreground"
            onClick={() => setExtendedMode(!extendedMode)}
          >
            {extendedMode ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {extendedMode ? t("quickBook.minimalMode") : t("quickBook.extendedMode")}
          </Button>

          {/* Extended fields */}
          {extendedMode && (
            <>
              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("quickBook.date")}</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        {format(pickupDate, "dd/MM/yyyy")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={pickupDate}
                        onSelect={(d) => d && setPickupDate(d)}
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("quickBook.time")}</Label>
                  <div className="flex gap-2">
                    <Input
                      type="time"
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0 h-10 w-10"
                      title="Nu"
                      onClick={() => {
                        const now = new Date();
                        setPickupTime(format(now, "HH:mm"));
                        setPickupDate(now);
                      }}
                    >
                      <LocateFixed className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Passengers */}
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {t("quickBook.passengers")}
                </Label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((n) => (
                    <Button
                      key={n}
                      type="button"
                      variant={passengers === n ? "default" : "outline"}
                      size="sm"
                      className="flex-1"
                      onClick={() => setPassengers(n)}
                    >
                      {n === 4 ? "4+" : n}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  {t("quickBook.notes")}
                </Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("quickBook.notesPlaceholder")}
                  rows={2}
                />
              </div>
            </>
          )}
        </div>

        <div className="border-t bg-background px-4 py-3 pb-safe space-y-2">
          <Button onClick={handleSubmit} disabled={submitting} className="w-full">
            {submitting ? t("quickBook.submitting") : t("quickBook.submit")}
          </Button>
          <Button variant="outline" className="w-full" onClick={() => setOpen(false)}>
            {t("quickBook.cancel")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
