import { useEffect, useState, useMemo } from "react";
import { Users, Check, Loader2, AlertTriangle, Building2, Layers, Tag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBooking } from "../BookingContext";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { usePricingConfig } from "@/hooks/usePricing";
import { calculatePrice, calculateHourlyPrice, formatPrice, type PriceBreakdown } from "@/lib/pricing";
import { useAvailableVehiclesWithDrivers } from "@/hooks/useAvailableVehiclesWithDrivers";
import { useActiveHubLocations } from "@/hooks/useHubLocations";
import { useActiveZonePricingTiers } from "@/hooks/useZonePricingTiers";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import ownVehicleImg from "@/assets/own-vehicle.png";

const VehicleStep = () => {
  const { t } = useTranslation('booking');
  const { user } = useAuth();
  const { 
    selectedVehicleId, 
    setSelectedVehicleId, 
    passengers, 
    setCalculatedPrice,
    setFirstRideDiscount,
    mode,
    routeDistance,
    routeDuration,
    isRouteEstimate,
    hourlyDuration,
    pickupAddress,
    pickupCoords,
    destinationAddress,
    getPickupDateTime,
    date,
    time,
    setZoneInfo,
  } = useBooking();
  
  const [priceBreakdown, setPriceBreakdown] = useState<PriceBreakdown | null>(null);
  const [completedRidesCount, setCompletedRidesCount] = useState<number | null>(null);
  
  const { data: pricingConfig, isLoading: isPricingLoading } = usePricingConfig();
  const { data: hubs = [] } = useActiveHubLocations();
  const { data: zoneTiers = [] } = useActiveZonePricingTiers();

  // Format date for availability check
  const dateString = date ? format(date, "yyyy-MM-dd") : null;

  // Use new hook that checks driver availability
  const { data: vehicles = [], isLoading } = useAvailableVehiclesWithDrivers(
    dateString,
    time,
    passengers
  );

  // Filter to only vehicles with available drivers
  const availableVehicles = vehicles.filter(v => v.hasAvailableDriver);
  const unavailableVehicles = vehicles.filter(v => !v.hasAvailableDriver);

  // Auto-select vehicle when vehicles are loaded
  useEffect(() => {
    if (availableVehicles.length === 0 || selectedVehicleId) return;

    // Check if current selection is still available
    const currentStillAvailable = availableVehicles.some(v => v.id === selectedVehicleId);
    if (currentStillAvailable) return;

    let vehicleToSelect = availableVehicles[0];

    if (availableVehicles.length === 1) {
      vehicleToSelect = availableVehicles[0];
    } else {
      // Multiple vehicles: select highest seats (last in ascending order)
      // or second highest if more than 2
      const sortedBySeats = [...availableVehicles].sort((a, b) => b.seats - a.seats);
      vehicleToSelect = sortedBySeats.length >= 2 ? sortedBySeats[1] : sortedBySeats[0];
    }

    if (vehicleToSelect) {
      setSelectedVehicleId(vehicleToSelect.id);
    }
  }, [availableVehicles, selectedVehicleId, setSelectedVehicleId]);

  // Check if user is eligible for first-ride discount
  useEffect(() => {
    const checkFirstRide = async () => {
      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("completed_rides_count")
          .eq("id", user.id)
          .single();
        setCompletedRidesCount(data?.completed_rides_count ?? 0);
      } else {
        // Guest users always get the discount (0 completed rides)
        setCompletedRidesCount(0);
      }
    };
    checkFirstRide();
  }, [user]);

  const isFirstRide = completedRidesCount !== null && completedRidesCount === 0;
  const FIRST_RIDE_DISCOUNT_PERCENT = 10;
  const isOwnVehicle = selectedVehicleId === "own-vehicle";

  // Chauffeur-only hourly rate from pricing config
  const chauffeurOnlyRate = useMemo(() => {
    return Number(pricingConfig?.hourly_rate) || 45;
  }, [pricingConfig]);

  // Calculate price when route data or pricing config changes
  useEffect(() => {
    if (!pricingConfig) {
      setCalculatedPrice(null);
      setFirstRideDiscount(null, null, false);
      setZoneInfo(null);
      return;
    }
    
    const pickupTime = getPickupDateTime();
    if (!pickupTime) {
      setCalculatedPrice(null);
      setFirstRideDiscount(null, null, false);
      setZoneInfo(null);
      return;
    }

    let breakdown: PriceBreakdown;

    if (mode === "hourly") {
      breakdown = calculateHourlyPrice({
        hours: hourlyDuration,
        pricing: pricingConfig,
        pickupTime,
        pickupAddress,
        isOwnVehicle,
        pickupLat: pickupCoords?.lat,
        pickupLng: pickupCoords?.lng,
        hubs,
        zoneTiers,
      });
    } else {
      // Route mode - need distance and duration
      if (!routeDistance || !routeDuration) {
        setCalculatedPrice(null);
        setFirstRideDiscount(null, null, false);
        setZoneInfo(null);
        return;
      }
      
      breakdown = calculatePrice({
        distanceKm: routeDistance,
        durationMin: routeDuration,
        pricing: pricingConfig,
        pickupTime,
        pickupAddress,
        destinationAddress,
        pickupLat: pickupCoords?.lat,
        pickupLng: pickupCoords?.lng,
        hubs,
        zoneTiers,
      });
    }

    setPriceBreakdown(breakdown);

    // Apply first-ride discount
    if (isFirstRide) {
      const originalPrice = breakdown.totalPrice;
      const discountAmount = Math.round(originalPrice * FIRST_RIDE_DISCOUNT_PERCENT) / 100;
      const discountedPrice = Math.round((originalPrice - discountAmount) * 100) / 100;
      setCalculatedPrice(discountedPrice);
      setFirstRideDiscount(originalPrice, discountAmount, true);
    } else {
      setCalculatedPrice(breakdown.totalPrice);
      setFirstRideDiscount(null, null, false);
    }
    setZoneInfo(breakdown.zoneInfo);
  }, [pricingConfig, mode, routeDistance, routeDuration, hourlyDuration, pickupAddress, pickupCoords, destinationAddress, getPickupDateTime, setCalculatedPrice, setFirstRideDiscount, setZoneInfo, hubs, zoneTiers, isFirstRide, isOwnVehicle]);

  const handleSelectVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
  };

  if (isLoading || isPricingLoading) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-4">
          <h2 className="text-xl font-semibold text-foreground">{t('chooseYourVehicle')}</h2>
          <p className="text-sm text-muted-foreground mt-1">{t('selectFromAvailable')}</p>
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 border border-border rounded-lg">
            <Skeleton className="h-24 w-full mb-3" />
            <Skeleton className="h-4 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (availableVehicles.length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-center py-8">
          <h2 className="text-xl font-semibold text-foreground mb-2">{t('noVehiclesAvailable')}</h2>
          <p className="text-muted-foreground">
            {vehicles.length > 0 
              ? t('noDriversAvailable')
              : t('noVehiclesForPassengers', { passengers })
            }
          </p>
        </div>
        
        {unavailableVehicles.length > 0 && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {t('vehiclesNoDriver', { count: unavailableVehicles.length })}
            </AlertDescription>
          </Alert>
        )}
      </div>
    );
  }

  const showPrice = priceBreakdown !== null;

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">{t('chooseYourVehicle')}</h2>
        <p className="text-sm text-muted-foreground mt-1">{t('selectFromAvailable')}</p>
      </div>

      {/* Route summary */}
      {mode === "route" && routeDistance && routeDuration && (
        <div className="p-3 bg-secondary rounded-lg text-sm transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('routeSummary')}</span>
            <span className="font-medium">
              {routeDistance} {t('km')} • ~{routeDuration} {t('min')}
              {isRouteEstimate && ` (${t('estimate')})`}
            </span>
          </div>
        </div>
      )}

      {/* Zone info display */}
      {priceBreakdown?.zoneInfo?.hub && (
        <div className="p-3 bg-secondary/50 rounded-lg text-sm space-y-1">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{t('nearestHub')}:</span>
            <span className="font-medium">{priceBreakdown.zoneInfo.hub.name}</span>
            <span className="text-muted-foreground">({priceBreakdown.zoneInfo.distanceToHub.toFixed(1)} {t('km')})</span>
          </div>
          {priceBreakdown.zoneInfo.zone && (
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{t('zone')}:</span>
              <Badge variant={priceBreakdown.requiresQuote ? "destructive" : "secondary"}>
                {priceBreakdown.zoneInfo.zone.zone_name}
              </Badge>
              {priceBreakdown.zonePositioningFee > 0 && (
                <span className="text-primary font-medium">+€{priceBreakdown.zonePositioningFee.toFixed(0)}</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Zone 5 - Quote Required Warning */}
      {priceBreakdown?.requiresQuote && (
        <Alert className="bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
            {t('quoteOutsideArea')}
          </AlertDescription>
        </Alert>
      )}

       {/* Price breakdown */}
       {showPrice && priceBreakdown && !priceBreakdown.requiresQuote && (
         <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2 transition-all duration-200">
           <div className="flex items-center justify-between">
             <span className="font-semibold text-foreground">{t('estimatedPrice')}:</span>
             <div className="flex items-center gap-2">
               {isFirstRide && (
                 <span className="text-sm line-through text-muted-foreground">
                   {formatPrice(priceBreakdown.totalPrice)}
                 </span>
               )}
               <span className="text-xl font-bold text-primary">
                 {isFirstRide 
                   ? formatPrice(Math.round((priceBreakdown.totalPrice * (100 - FIRST_RIDE_DISCOUNT_PERCENT)) / 100 * 100) / 100)
                   : formatPrice(priceBreakdown.totalPrice)
                 }
               </span>
             </div>
           </div>
           {isFirstRide && (
             <div className="flex items-center gap-2 text-sm text-success">
               <Tag className="w-4 h-4" />
               <span className="font-medium">{t('booking:firstRideDiscount', { percent: FIRST_RIDE_DISCOUNT_PERCENT })}</span>
             </div>
           )}
           {priceBreakdown.surchargesApplied.length > 0 && (
             <div className="flex flex-wrap gap-1">
               {priceBreakdown.surchargesApplied.map((surcharge, i) => (
                 <Badge key={i} variant="secondary" className="text-xs">
                   {surcharge}
                 </Badge>
               ))}
             </div>
           )}
         </div>
       )}

      {!showPrice && mode === "route" && (
        <div className="p-3 bg-muted rounded-lg text-sm text-center text-muted-foreground transition-all duration-200">
          <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
          {t('priceCalculating')}
        </div>
      )}

      {/* Own Vehicle option (hourly mode only) */}
      {mode === "hourly" && (
        <div
          className={cn(
            "p-4 border rounded-lg transition-all duration-200 cursor-pointer",
            isOwnVehicle
              ? "border-primary bg-primary/5 ring-1 ring-primary"
              : "border-border hover:border-muted-foreground/50"
          )}
          onClick={() => handleSelectVehicle("own-vehicle")}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="w-full h-24 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                <img src={ownVehicleImg} alt="Own vehicle" className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal dark:brightness-90" />
              </div>
              <h3 className="font-semibold text-foreground">{t('ownVehicle')}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t('ownVehicleDesc')}</p>
              <Badge variant="secondary" className="mt-2">
                {t('chauffeurOnlyRate', { rate: chauffeurOnlyRate })}
              </Badge>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant="secondary" className="bg-success/10 text-success border-success/20">
                {t('available')}
              </Badge>
              <Button
                variant={isOwnVehicle ? "taxi" : "outline"}
                size="sm"
                className="mt-2"
              >
                {isOwnVehicle ? (
                  <>
                    <Check className="w-4 h-4 mr-1" />
                    {t('selected')}
                  </>
                ) : (
                  t('select')
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {availableVehicles.map((vehicle) => {
          const isSelected = selectedVehicleId === vehicle.id;
          const displayName = vehicle.brand 
            ? `${vehicle.brand} ${vehicle.model}` 
            : vehicle.model;
          
          return (
            <div
              key={vehicle.id}
              className={cn(
                "p-4 border rounded-lg transition-all duration-200 cursor-pointer",
                isSelected
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:border-muted-foreground/50"
              )}
              onClick={() => handleSelectVehicle(vehicle.id)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  {/* Vehicle Image */}
                  <div className="w-full h-24 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                    {vehicle.image_url ? (
                      <img 
                        src={vehicle.image_url} 
                        alt={displayName}
                        className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal dark:brightness-90"
                      />
                    ) : (
                      <span className="text-3xl">🚗</span>
                    )}
                  </div>
                  
                  <h3 className="font-semibold text-foreground">{displayName}</h3>
                  
                    <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {vehicle.seats} {t('seats')}
                      </span>
                      {vehicle.color && (
                        <span className="capitalize">{vehicle.color}</span>
                      )}
                    </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Badge variant="secondary" className="bg-success/10 text-success border-success/20">
                    {t('available')}
                  </Badge>

                  <Button
                    variant={isSelected ? "taxi" : "outline"}
                    size="sm"
                    className="mt-2"
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        {t('selected')}
                      </>
                    ) : (
                      t('select')
                    )}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Show warning if some vehicles are unavailable */}
      {unavailableVehicles.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          {t('otherVehiclesUnavailable', { count: unavailableVehicles.length })}
        </p>
      )}
    </div>
  );
};

export default VehicleStep;
