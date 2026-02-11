import { useState, useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { calculateDistanceKm } from "@/lib/advancedPricing";

export interface TrackingData {
  rideId: string;
  rideStatus: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupLat: number | null;
  pickupLng: number | null;
  dropoffLat: number | null;
  dropoffLng: number | null;
  pickupTime: string;
  price: number | null;
  driverName: string | null;
  driverRating: number | null;
  vehicleModel: string | null;
  vehicleBrand: string | null;
  vehicleColor: string | null;
  vehicleLicensePlate: string | null;
  vehicleImageUrl: string | null;
  driverLat: number | null;
  driverLng: number | null;
  driverLastUpdate: string | null;
  etaMinutes: number | null;
  distanceKm: number | null;
}

/**
 * Real-time ride tracking hook for customers.
 * Subscribes to driver location changes via Supabase Realtime.
 */
export function useRideTracking(rideId?: string) {
  const queryClient = useQueryClient();
  const [driverLat, setDriverLat] = useState<number | null>(null);
  const [driverLng, setDriverLng] = useState<number | null>(null);
  const [driverLastUpdate, setDriverLastUpdate] = useState<string | null>(null);

  // Fetch ride + driver + vehicle data
  const { data: rideData, isLoading } = useQuery({
    queryKey: ["ride-tracking", rideId],
    queryFn: async () => {
      if (!rideId) return null;

      const { data, error } = await supabase
        .from("rides")
        .select(`
          id, status, pickup_location, dropoff_location,
          pickup_lat, pickup_lng, dropoff_lat, dropoff_lng,
          pickup_time, price, driver_id,
          driver:drivers!rides_driver_id_fkey(
            id, current_lat, current_lng, last_location_update, rating,
            profile:profiles!drivers_profile_id_fkey(full_name),
            vehicle:vehicles!drivers_vehicle_id_fkey(model, brand, color, license_plate, image_url)
          )
        `)
        .eq("id", rideId)
        .single();

      if (error) throw error;

      const driver = data.driver as any;
      if (driver?.current_lat) setDriverLat(Number(driver.current_lat));
      if (driver?.current_lng) setDriverLng(Number(driver.current_lng));
      if (driver?.last_location_update) setDriverLastUpdate(driver.last_location_update);

      return data;
    },
    enabled: !!rideId,
    staleTime: 10000,
  });

  // Subscribe to realtime driver location updates
  useEffect(() => {
    const driverId = (rideData?.driver as any)?.id;
    if (!driverId) return;

    const channel = supabase
      .channel(`driver-location-${driverId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "drivers",
          filter: `id=eq.${driverId}`,
        },
        (payload) => {
          const newData = payload.new as any;
          if (newData.current_lat != null) setDriverLat(Number(newData.current_lat));
          if (newData.current_lng != null) setDriverLng(Number(newData.current_lng));
          if (newData.last_location_update) setDriverLastUpdate(newData.last_location_update);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [(rideData?.driver as any)?.id]);

  // Also subscribe to ride status changes
  useEffect(() => {
    if (!rideId) return;

    const channel = supabase
      .channel(`ride-status-${rideId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rides",
          filter: `id=eq.${rideId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["ride-tracking", rideId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [rideId, queryClient]);

  // Calculate ETA
  let etaMinutes: number | null = null;
  let distanceKm: number | null = null;

  const targetLat = rideData?.status === "in_progress" ? rideData.dropoff_lat : rideData?.pickup_lat;
  const targetLng = rideData?.status === "in_progress" ? rideData.dropoff_lng : rideData?.pickup_lng;

  if (driverLat && driverLng && targetLat && targetLng) {
    distanceKm = calculateDistanceKm(driverLat, driverLng, Number(targetLat), Number(targetLng));
    const avgSpeedKmPerMin = 0.67; // ~40 km/h
    etaMinutes = Math.max(1, Math.round(distanceKm / avgSpeedKmPerMin));
  }

  const driver = rideData?.driver as any;

  const trackingData: TrackingData | null = rideData
    ? {
        rideId: rideData.id,
        rideStatus: rideData.status,
        pickupLocation: rideData.pickup_location,
        dropoffLocation: rideData.dropoff_location,
        pickupLat: rideData.pickup_lat ? Number(rideData.pickup_lat) : null,
        pickupLng: rideData.pickup_lng ? Number(rideData.pickup_lng) : null,
        dropoffLat: rideData.dropoff_lat ? Number(rideData.dropoff_lat) : null,
        dropoffLng: rideData.dropoff_lng ? Number(rideData.dropoff_lng) : null,
        pickupTime: rideData.pickup_time,
        price: rideData.price ? Number(rideData.price) : null,
        driverName: driver?.profile?.full_name || null,
        driverRating: driver?.rating ? Number(driver.rating) : null,
        vehicleModel: driver?.vehicle?.model || null,
        vehicleBrand: driver?.vehicle?.brand || null,
        vehicleColor: driver?.vehicle?.color || null,
        vehicleLicensePlate: driver?.vehicle?.license_plate || null,
        vehicleImageUrl: driver?.vehicle?.image_url || null,
        driverLat,
        driverLng,
        driverLastUpdate,
        etaMinutes,
        distanceKm,
      }
    : null;

  return { trackingData, isLoading };
}
