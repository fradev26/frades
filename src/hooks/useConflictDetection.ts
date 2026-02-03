import { useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { addMinutes, isBefore, isAfter } from "date-fns";

interface Coordinates {
  lat: number;
  lng: number;
}

interface RideForConflict {
  id: string;
  pickup_time: string;
  estimated_duration_minutes: number | null;
  pickup_lat: number | null;
  pickup_lng: number | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  pickup_location: string;
  dropoff_location: string;
}

export interface ConflictResult {
  rideAId: string;
  rideBId: string;
  hasConflict: boolean;
  travelTimeMinutes: number;
  bufferMinutes: number;
  earliestArrival: Date;
  requiredArrival: Date;
  gapMinutes: number; // Negative = conflict, positive = ok
  isEstimate: boolean;
}

const DEFAULT_RIDE_DURATION = 30; // Default if not set
const DEFAULT_BUFFER = 15; // Minutes buffer between rides

export function useConflictDetection() {
  const [conflicts, setConflicts] = useState<ConflictResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const checkConflictBetweenRides = useCallback(async (
    rideA: RideForConflict,
    rideB: RideForConflict
  ): Promise<ConflictResult | null> => {
    // Need coordinates for both rides
    if (!rideA.dropoff_lat || !rideA.dropoff_lng || !rideB.pickup_lat || !rideB.pickup_lng) {
      console.log("Missing coordinates for conflict check", rideA.id, rideB.id);
      return null;
    }

    try {
      // Calculate when ride A ends
      const rideAStart = new Date(rideA.pickup_time);
      const rideADuration = rideA.estimated_duration_minutes || DEFAULT_RIDE_DURATION;
      const rideAEnd = addMinutes(rideAStart, rideADuration);

      // Get travel time from ride A dropoff to ride B pickup
      const { data, error } = await supabase.functions.invoke('calculate-travel-time', {
        body: {
          from: { lat: rideA.dropoff_lat, lng: rideA.dropoff_lng },
          to: { lat: rideB.pickup_lat, lng: rideB.pickup_lng },
          buffer_minutes: DEFAULT_BUFFER,
        },
      });

      if (error || data?.error) {
        console.error("Failed to calculate travel time:", error || data?.error);
        return null;
      }

      const travelTimeMinutes = data.duration_minutes;
      const bufferMinutes = data.buffer_minutes || DEFAULT_BUFFER;
      const totalMinutes = data.total_minutes;

      // Calculate earliest possible arrival at ride B pickup
      const earliestArrival = addMinutes(rideAEnd, totalMinutes);
      const requiredArrival = new Date(rideB.pickup_time);

      // Check for conflict
      const hasConflict = isAfter(earliestArrival, requiredArrival);
      const gapMinutes = Math.round((requiredArrival.getTime() - earliestArrival.getTime()) / 60000);

      return {
        rideAId: rideA.id,
        rideBId: rideB.id,
        hasConflict,
        travelTimeMinutes,
        bufferMinutes,
        earliestArrival,
        requiredArrival,
        gapMinutes,
        isEstimate: data.is_estimate || false,
      };

    } catch (err) {
      console.error("Error checking conflict:", err);
      return null;
    }
  }, []);

  const detectConflicts = useCallback(async (
    rides: RideForConflict[],
    driverId?: string
  ): Promise<ConflictResult[]> => {
    if (rides.length < 2) {
      setConflicts([]);
      return [];
    }

    setIsLoading(true);
    const detectedConflicts: ConflictResult[] = [];

    try {
      // Sort rides by pickup time
      const sortedRides = [...rides].sort(
        (a, b) => new Date(a.pickup_time).getTime() - new Date(b.pickup_time).getTime()
      );

      // Check each consecutive pair
      for (let i = 0; i < sortedRides.length - 1; i++) {
        const rideA = sortedRides[i];
        const rideB = sortedRides[i + 1];

        const result = await checkConflictBetweenRides(rideA, rideB);
        if (result) {
          detectedConflicts.push(result);
        }
      }

      setConflicts(detectedConflicts);
      return detectedConflicts;

    } finally {
      setIsLoading(false);
    }
  }, [checkConflictBetweenRides]);

  // Get conflict for a specific ride
  const getConflictForRide = useCallback((rideId: string): ConflictResult | undefined => {
    return conflicts.find(c => c.rideBId === rideId && c.hasConflict);
  }, [conflicts]);

  // Check if a specific ride has a conflict
  const hasConflictForRide = useCallback((rideId: string): boolean => {
    return conflicts.some(c => c.rideBId === rideId && c.hasConflict);
  }, [conflicts]);

  // Get all conflicts
  const activeConflicts = useMemo(() => 
    conflicts.filter(c => c.hasConflict),
    [conflicts]
  );

  return {
    conflicts,
    activeConflicts,
    isLoading,
    detectConflicts,
    checkConflictBetweenRides,
    getConflictForRide,
    hasConflictForRide,
  };
}
