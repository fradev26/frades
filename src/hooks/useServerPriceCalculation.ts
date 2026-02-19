import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ServerPriceBreakdown {
  basePrice: number;
  distancePrice: number;
  timePrice: number;
  nightSurcharge: number;
  weekendSurcharge: number;
  airportSurcharge: number;
  zonePositioningFee: number;
  totalPrice: number;
  surchargesApplied: string[];
  zoneInfo: {
    hubName: string | null;
    distanceToHub: number;
    zoneName: string | null;
    zoneNumber: number | null;
    positioningFee: number;
    requiresQuote: boolean;
  } | null;
  requiresQuote: boolean;
  minimumFareApplied: boolean;
  publicTariffs: {
    hourlyRate: number;
    chauffeurOnlyRate: number;
    fullHourlyRate: number;
  };
}

interface CalculatePriceParams {
  mode: "route" | "hourly" | "airport";
  distanceKm?: number | null;
  durationMin?: number | null;
  pickupTime?: Date | null;
  pickupAddress?: string;
  destinationAddress?: string;
  pickupLat?: number;
  pickupLng?: number;
  hourlyDuration?: number;
  isOwnVehicle?: boolean;
  // Airport mode fields
  airportBasePrice?: number;
  airportDirection?: "to" | "from";
  isPremiumCorporate?: boolean;
}

export function useServerPriceCalculation(params: CalculatePriceParams | null) {
  const [data, setData] = useState<ServerPriceBreakdown | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculate = useCallback(async () => {
    if (!params) {
      setData(null);
      return;
    }

    const { mode, distanceKm, durationMin, pickupTime, hourlyDuration } = params;

    // Validate we have enough data
    if (mode === "route" && (!distanceKm || !durationMin)) {
      setData(null);
      return;
    }
    if (mode === "hourly" && !hourlyDuration) {
      setData(null);
      return;
    }
    if (mode === "airport" && !params.airportBasePrice) {
      setData(null);
      return;
    }
    if (!pickupTime) {
      setData(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke(
        "calculate-price",
        {
          body: {
            mode,
            distanceKm,
            durationMin,
            pickupTime: pickupTime.toISOString(),
            pickupAddress: params.pickupAddress || "",
            destinationAddress: params.destinationAddress || "",
            pickupLat: params.pickupLat,
            pickupLng: params.pickupLng,
            hourlyDuration,
            isOwnVehicle: params.isOwnVehicle || false,
            // Airport mode fields
            airportBasePrice: params.airportBasePrice,
            airportDirection: params.airportDirection,
            isPremiumCorporate: params.isPremiumCorporate,
          },
        }
      );

      if (fnError) throw fnError;
      if (result?.error) throw new Error(result.error);

      setData(result as ServerPriceBreakdown);
    } catch (err: any) {
      console.error("Server price calculation error:", err);
      setError(err.message || "Price calculation failed");
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [
    params?.mode,
    params?.distanceKm,
    params?.durationMin,
    params?.pickupTime?.getTime(),
    params?.pickupAddress,
    params?.destinationAddress,
    params?.pickupLat,
    params?.pickupLng,
    params?.hourlyDuration,
    params?.isOwnVehicle,
    params?.airportBasePrice,
    params?.airportDirection,
    params?.isPremiumCorporate,
  ]);

  useEffect(() => {
    const timer = setTimeout(calculate, 300); // debounce
    return () => clearTimeout(timer);
  }, [calculate]);

  return { data, isLoading, error };
}

export function formatPrice(price: number): string {
  return `€${price.toFixed(2).replace(".", ",")}`;
}
