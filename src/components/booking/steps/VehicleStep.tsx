import { useEffect, useState } from "react";
import { Users, Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useBooking } from "../BookingContext";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePricingConfig } from "@/hooks/usePricing";
import { calculatePrice, calculateHourlyPrice, formatPrice, type PriceBreakdown } from "@/lib/pricing";
import { useQuery } from "@tanstack/react-query";

interface Vehicle {
  id: string;
  model: string;
  brand: string | null;
  seats: number;
  status: string;
  color: string | null;
  image_url: string | null;
}

const VehicleStep = () => {
  const { 
    selectedVehicleId, 
    setSelectedVehicleId, 
    passengers, 
    setCalculatedPrice,
    mode,
    routeDistance,
    routeDuration,
    isRouteEstimate,
    hourlyDuration,
    pickupAddress,
    destinationAddress,
    getPickupDateTime,
  } = useBooking();
  
  const [priceBreakdown, setPriceBreakdown] = useState<PriceBreakdown | null>(null);
  
  const { data: pricingConfig, isLoading: isPricingLoading } = usePricingConfig();

  // Use React Query for vehicle fetching with caching
  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ["available-vehicles", passengers],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .eq("status", "available")
        .gte("seats", passengers)
        .order("seats", { ascending: true });

      if (error) throw error;
      return (data || []) as Vehicle[];
    },
    staleTime: 60000, // Cache for 1 minute
  });

  // Auto-select vehicle when vehicles are loaded
  useEffect(() => {
    if (vehicles.length === 0 || selectedVehicleId) return;

    let vehicleToSelect: Vehicle | undefined;

    if (vehicles.length === 1) {
      // Only 1 vehicle: select it
      vehicleToSelect = vehicles[0];
    } else {
      // Multiple vehicles: select highest seats (last in ascending order)
      // or second highest if more than 2
      const sortedBySeats = [...vehicles].sort((a, b) => b.seats - a.seats);
      vehicleToSelect = sortedBySeats.length >= 2 ? sortedBySeats[1] : sortedBySeats[0];
    }

    if (vehicleToSelect) {
      setSelectedVehicleId(vehicleToSelect.id);
    }
  }, [vehicles, selectedVehicleId, setSelectedVehicleId]);

  // Calculate price when route data or pricing config changes
  useEffect(() => {
    if (!pricingConfig) return;
    
    const pickupTime = getPickupDateTime();
    if (!pickupTime) return;

    let breakdown: PriceBreakdown;

    if (mode === "hourly") {
      breakdown = calculateHourlyPrice({
        hours: hourlyDuration,
        pricing: pricingConfig,
        pickupTime,
        pickupAddress,
      });
    } else {
      // Route mode - need distance and duration
      if (!routeDistance || !routeDuration) return;
      
      breakdown = calculatePrice({
        distanceKm: routeDistance,
        durationMin: routeDuration,
        pricing: pricingConfig,
        pickupTime,
        pickupAddress,
        destinationAddress,
      });
    }

    setPriceBreakdown(breakdown);
  }, [pricingConfig, mode, routeDistance, routeDuration, hourlyDuration, pickupAddress, destinationAddress, getPickupDateTime]);

  const handleSelectVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    if (priceBreakdown) {
      setCalculatedPrice(priceBreakdown.totalPrice);
    }
  };

  if (isLoading || isPricingLoading) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-4">
          <h2 className="text-xl font-semibold text-foreground">Kies Uw Voertuig</h2>
          <p className="text-sm text-muted-foreground mt-1">Selecteer uit beschikbare voertuigen</p>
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

  if (vehicles.length === 0) {
    return (
      <div className="text-center py-8">
        <h2 className="text-xl font-semibold text-foreground mb-2">Geen Voertuigen Beschikbaar</h2>
        <p className="text-muted-foreground">
          Sorry, geen voertuigen beschikbaar voor {passengers} passagiers op dit moment.
        </p>
      </div>
    );
  }

  const showPrice = priceBreakdown !== null;

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Kies Uw Voertuig</h2>
        <p className="text-sm text-muted-foreground mt-1">Selecteer uit beschikbare voertuigen</p>
      </div>

      {/* Route summary */}
      {mode === "route" && routeDistance && routeDuration && (
        <div className="p-3 bg-secondary rounded-lg text-sm transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Route:</span>
            <span className="font-medium">
              {routeDistance} km • ~{routeDuration} min
              {isRouteEstimate && " (schatting)"}
            </span>
          </div>
        </div>
      )}

      {/* Price breakdown */}
      {showPrice && priceBreakdown && (
        <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">Geschatte prijs:</span>
            <span className="text-xl font-bold text-primary">
              {formatPrice(priceBreakdown.totalPrice)}
            </span>
          </div>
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
          Prijs berekenen...
        </div>
      )}

      <div className="space-y-3">
        {vehicles.map((vehicle) => {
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
                      {vehicle.seats} zitplaatsen
                    </span>
                    {vehicle.color && (
                      <span className="capitalize">{vehicle.color}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Badge variant="secondary" className="bg-success/10 text-success border-success/20">
                    Beschikbaar
                  </Badge>

                  <Button
                    variant={isSelected ? "taxi" : "outline"}
                    size="sm"
                    className="mt-2"
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        Geselecteerd
                      </>
                    ) : (
                      "Selecteer"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VehicleStep;
