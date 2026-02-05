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

      // Query real-time driver location from database
      const { data: driver, error } = await supabase
        .from("drivers")
        .select(`
          id,
          current_lat,
          current_lng,
          last_location_update,
          vehicle:vehicles!drivers_vehicle_id_fkey(
            id,
            home_base,
            current_location
          )
        `)
        .eq("id", driverId)
        .single();

      if (error) throw error;
      
      // Use real GPS location if available, otherwise fall back to hub
      if (driver?.current_lat && driver?.current_lng) {
        return {
          driverId: driver.id,
          lat: Number(driver.current_lat),
          lng: Number(driver.current_lng),
          updatedAt: driver.last_location_update || new Date().toISOString(),
        } as DriverLocation;
      }
      
      // Fallback: Use Gent as default if no real location available
      return {
        driverId: driver.id,
        lat: 51.0543,
        lng: 3.7174,
        updatedAt: new Date().toISOString(),
      } as DriverLocation;
    },
    enabled: enabled && !!driverId && pickupLat !== undefined && pickupLng !== undefined,
    staleTime: 15000, // 15 seconds (GPS updates every 30s)
    refetchInterval: 30000, // Refetch every 30 seconds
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
