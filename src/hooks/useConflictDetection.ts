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
  vehicle_id?: string | null; // Added for vehicle-based conflict detection
}

export interface ConflictResult {
  rideAId: string;
  rideBId: string;
  hasConflict: boolean;
  travelTimeMinutes: number;
  travelTimeWithTraffic: number;
  bufferMinutes: number;
  earliestArrival: Date;
  requiredArrival: Date;
  gapMinutes: number; // Negative = conflict, positive = ok
  isEstimate: boolean;
  isRushHour: boolean;
  trafficMultiplier: number;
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
      
      // Calculate the time when the driver needs to leave for ride B
      const rideBStart = new Date(rideB.pickup_time);

      // Get travel time from ride A dropoff to ride B pickup
      const { data, error } = await supabase.functions.invoke('calculate-travel-time', {
        body: {
          from: { lat: rideA.dropoff_lat, lng: rideA.dropoff_lng },
          to: { lat: rideB.pickup_lat, lng: rideB.pickup_lng },
          buffer_minutes: DEFAULT_BUFFER,
          pickup_time: rideB.pickup_time, // Pass pickup time for traffic calculation
        },
      });

      if (error || data?.error) {
        console.error("Failed to calculate travel time:", error || data?.error);
        return null;
      }

      const travelTimeMinutes = data.duration_minutes;
      const travelTimeWithTraffic = data.duration_with_traffic || data.duration_minutes;
      const bufferMinutes = data.buffer_minutes || DEFAULT_BUFFER;
      const totalMinutes = data.total_minutes;

      // Calculate earliest possible arrival at ride B pickup (using traffic-adjusted time)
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
        travelTimeWithTraffic,
        bufferMinutes,
        earliestArrival,
        requiredArrival,
        gapMinutes,
        isEstimate: data.is_estimate || false,
        isRushHour: data.is_rush_hour || false,
        trafficMultiplier: data.traffic_multiplier || 1,
      };

    } catch (err) {
      console.error("Error checking conflict:", err);
      return null;
    }
  }, []);

  const detectConflicts = useCallback(async (
    rides: RideForConflict[],
    vehicleId?: string // Now accepts vehicleId instead of driverId
  ): Promise<ConflictResult[]> => {
    if (rides.length < 2) {
      setConflicts([]);
      return [];
    }

    setIsLoading(true);
    const detectedConflicts: ConflictResult[] = [];

    try {
      // Filter rides by vehicle if specified
      let ridesToCheck = rides;
      if (vehicleId) {
        ridesToCheck = rides.filter(r => r.vehicle_id === vehicleId);
      }

      // Group rides by vehicle_id for per-vehicle conflict detection
      const ridesByVehicle = new Map<string, RideForConflict[]>();
      for (const ride of ridesToCheck) {
        const vId = ride.vehicle_id || "unassigned";
        if (!ridesByVehicle.has(vId)) {
          ridesByVehicle.set(vId, []);
        }
        ridesByVehicle.get(vId)!.push(ride);
      }

      // Check conflicts per vehicle
      for (const [vId, vehicleRides] of ridesByVehicle) {
        if (vehicleRides.length < 2) continue;

        // Sort rides by pickup time
        const sortedRides = [...vehicleRides].sort(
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
