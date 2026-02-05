import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { calculateDistanceKm } from "@/lib/advancedPricing";

interface DriverLocation {
  driverId: string;
  lat: number;
  lng: number;
  updatedAt: string;
}

interface UseDriverEtaParams {
  driverId?: string;
  pickupLat?: number;
  pickupLng?: number;
  enabled?: boolean;
}

interface DriverEtaResult {
  etaMinutes: number | null;
  distanceKm: number | null;
  driverLocation: DriverLocation | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Hook to calculate driver ETA to pickup location
 * Used for ETA-based positioning fee discounts
 * 
 * Note: This currently uses a simple distance-based estimate.
 * For production, integrate with a real-time location service.
 */
export const useDriverEta = ({
  driverId,
  pickupLat,
  pickupLng,
  enabled = true,
}: UseDriverEtaParams): DriverEtaResult => {
  const query = useQuery({
    queryKey: ["driver-eta", driverId, pickupLat, pickupLng],
    queryFn: async () => {
      if (!driverId || pickupLat === undefined || pickupLng === undefined) {
        return null;
      }

      // For now, we'll use the driver's assigned vehicle's home_base
      // In a real implementation, you'd query real-time driver location
      const { data: driver, error } = await supabase
        .from("drivers")
        .select(`
          id,
          vehicle:vehicles!drivers_vehicle_id_fkey(
            id,
            home_base,
            current_location
          )
        `)
        .eq("id", driverId)
        .single();

      if (error) throw error;
      if (!driver?.vehicle) return null;

      // Parse location from vehicle (simplified - would use geocoding in production)
      // For now, return a mock location based on hub
      // This would be replaced with actual driver GPS in production
      
      return {
        driverId: driver.id,
        // Mock: Use Gent as default driver location if no real location
        lat: 51.0543,
        lng: 3.7174,
        updatedAt: new Date().toISOString(),
      } as DriverLocation;
    },
    enabled: enabled && !!driverId && pickupLat !== undefined && pickupLng !== undefined,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute
  });

  // Calculate ETA based on distance
  let etaMinutes: number | null = null;
  let distanceKm: number | null = null;

  if (query.data && pickupLat !== undefined && pickupLng !== undefined) {
    distanceKm = calculateDistanceKm(
      query.data.lat,
      query.data.lng,
      pickupLat,
      pickupLng
    );
    
    // Estimate: ~1.5 minutes per km in urban areas
    // Adjust based on time of day in production
    const avgSpeedKmPerMin = 0.67; // ~40 km/h average
    etaMinutes = Math.round(distanceKm / avgSpeedKmPerMin);
  }

  return {
    etaMinutes,
    distanceKm,
    driverLocation: query.data || null,
    isLoading: query.isLoading,
    error: query.error as Error | null,
  };
};

/**
 * Calculate ETA discount amount based on driver proximity
 * Used in booking flow when driver is assigned
 */
export const calculateEtaDiscount = (
  etaMinutes: number,
  zoneDistanceKm: number,
  positioningFee: number,
  maxDiscountPercent: number = 50
): number => {
  if (positioningFee <= 0 || etaMinutes <= 0) return 0;
  
  // Expected positioning time based on zone distance (1.5 min per km)
  const expectedPositioningTime = zoneDistanceKm * 1.5;
  
  if (etaMinutes >= expectedPositioningTime || expectedPositioningTime <= 0) {
    return 0;
  }
  
  // Calculate discount as percentage of positioning fee
  const savingsRatio = (expectedPositioningTime - etaMinutes) / expectedPositioningTime;
  const discountPercent = savingsRatio * maxDiscountPercent;
  const discountAmount = positioningFee * (discountPercent / 100);
  
  return Math.round(discountAmount * 100) / 100;
};
