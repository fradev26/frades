import { APP_VERSION } from "@/lib/updateBlockers";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentDriver } from "./useCurrentDriver";
import { startOfDay, endOfDay } from "date-fns";
import { toast } from "sonner";
import { showRideStartHint } from "@/hooks/useRideWakeLock";
import { getCurrentFix } from "@/lib/geoPosition";

/**
 * Shift-based filtering has been removed: drivers always see every ride
 * for their assigned vehicle. `driver_availability` is informational only.
 * This helper is kept as a no-op shim for any legacy import sites.
 */
const isRideInDriverAvailability = (): boolean => true;

export { isRideInDriverAvailability };

export interface DriverRide {
  id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  price: number | null;
  payment_status: string | null;
  payment_method: string | null;
  silent_ride: boolean | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  notes: string | null;
  estimated_duration_minutes: number | null;
  estimated_distance_km: number | null;
  stops: any[] | null;
  ride_type: string;
  // Waiting time tracking
  actual_waiting_minutes: number | null;
  waiting_started_at: string | null;
  waiting_cost: number | null;
  // Ride timing
  started_at: string | null;
  // Positioning time from hub
  travel_time_from_previous: number | null;
  vehicle: {
    id: string;
    license_plate: string;
    model: string;
    brand: string | null;
  } | null;
  customer_preferences?: {
    driver_communication: string | null;
    music_genres: string[] | null;
    silent_ride: boolean | null;
    playlist_links: Array<{ platform: string; url: string; name: string }> | null;
  } | null;
}

export interface UseDriverRidesResult {
  rides: DriverRide[];
  overdueOpenRides: DriverRide[];
  todayRides: DriverRide[];
  upcomingRides: DriverRide[];
  activeRide: DriverRide | null;
  pendingRides: DriverRide[];
  completedRides: DriverRide[];
  isLoading: boolean;
  error: Error | null;
  todayEarnings: number;
}

export const useDriverRides = () => {
  const { data: currentDriver, isLoading: isLoadingDriver } = useCurrentDriver();

  const query = useQuery({
    queryKey: ["driver-rides", currentDriver?.vehicle_id, currentDriver?.id],
    queryFn: async (): Promise<DriverRide[]> => {
      if (!currentDriver?.vehicle_id) {
        return [];
      }

      // Get rides from today and future, plus historical rides that were never closed.
      // No shift-based filtering: drivers always see every ride for their vehicle.
      const todayStart = startOfDay(new Date()).toISOString();

      const { data, error } = await supabase
        .from("rides")
        .select(`
          id,
          pickup_location,
          dropoff_location,
          pickup_time,
          status,
          price,
          payment_status,
          payment_method,
          silent_ride,
          customer_name,
          customer_phone,
          customer_email,
          notes,
          estimated_duration_minutes,
          estimated_distance_km,
          stops,
          customer_id,
          ride_type,
          actual_waiting_minutes,
          waiting_started_at,
          waiting_cost,
          started_at,
          travel_time_from_previous,
          vehicle:vehicles!rides_vehicle_id_fkey(
            id,
            license_plate,
            model,
            brand
          )
        `)
        .eq("vehicle_id", currentDriver.vehicle_id)
        .or(`pickup_time.gte.${todayStart},and(pickup_time.lt.${todayStart},status.in.(pending,accepted,in_progress))`)
        .neq("status", "cancelled")
        .order("pickup_time", { ascending: true });

      if (error) throw error;

      // Fetch customer preferences for each ride that has a customer_id
      const ridesWithPreferences = await Promise.all(
        (data || []).map(async (ride) => {
          let customerPreferences = null;

          if (ride.customer_id) {
            const { data: prefs } = await supabase
              .from("customer_preferences")
              .select("driver_communication, music_genres, silent_ride, playlist_links")
              .eq("user_id", ride.customer_id)
              .single();

            if (prefs) {
              customerPreferences = {
                driver_communication: prefs.driver_communication,
                music_genres: prefs.music_genres,
                silent_ride: prefs.silent_ride,
                playlist_links: prefs.playlist_links as Array<{ platform: string; url: string; name: string }> | null,
              };
            }
          }

          return {
            ...ride,
            customer_preferences: customerPreferences,
            vehicle: ride.vehicle || null,
          } as DriverRide;
        })
      );

      return ridesWithPreferences;
    },
    enabled: !!currentDriver?.vehicle_id,
    refetchInterval: 30000,
  });

  // Derive computed values from the rides data
  const rides = query.data || [];
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const todayRides = rides.filter(ride => {
    const pickupTime = new Date(ride.pickup_time);
    return pickupTime >= todayStart && pickupTime <= todayEnd;
  });

  const overdueOpenRides = rides.filter(ride => {
    const pickupTime = new Date(ride.pickup_time);
    return pickupTime < todayStart && (
      ride.status === "pending" ||
      ride.status === "accepted" ||
      ride.status === "in_progress"
    );
  });

  const upcomingRides = rides.filter(ride => {
    const pickupTime = new Date(ride.pickup_time);
    return pickupTime > todayEnd;
  });

  // Historical in-progress rides are shown in the dedicated overdue section,
  // so the active banner remains reserved for today's active ride.
  const activeRide = todayRides.find(ride => ride.status === "in_progress") || null;

  const pendingRides = todayRides.filter(
    ride => ride.status === "pending" || ride.status === "accepted"
  );

  const completedRides = todayRides.filter(ride => ride.status === "completed");

  const todayEarnings = completedRides.reduce(
    (sum, ride) => sum + (ride.price || 0),
    0
  );

  return {
    rides,
    overdueOpenRides,
    todayRides,
    upcomingRides,
    activeRide,
    pendingRides,
    completedRides,
    isLoading: isLoadingDriver || query.isLoading,
    error: query.error as Error | null,
    todayEarnings,
    refetch: query.refetch,
  };
};

export const useUpdateRideStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      rideId, 
      status 
    }: { 
      rideId: string; 
      status: "accepted" | "in_progress" | "completed" | "cancelled";
    }) => {
      const updateData: any = { status };
      
      if (status === "in_progress") {
        updateData.started_at = new Date().toISOString();
        updateData.time_source = "app";
        updateData.client_version = APP_VERSION;
        // Werkelijke vertrekpositie: nooit blokkeren als GPS faalt
        const fix = await getCurrentFix(10_000);
        if (fix) {
          updateData.actual_start_lat = fix.lat;
          updateData.actual_start_lng = fix.lng;
        } else {
          toast.warning("GPS niet beschikbaar", { description: "De rit is gestart zonder vertrekpositie." });
        }
      } else if (status === "completed") {
        // Afronden hoort via RideCompletionSheet (afstand + tijden verplicht)
        throw new Error("Rond de rit af via het afrondscherm");
      }

      const { data, error } = await supabase
        .from("rides")
        .update(updateData)
        .eq("id", rideId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
      queryClient.invalidateQueries({ queryKey: ["driver-active-track-ride"] });
      
      const statusMessages: Record<string, string> = {
        accepted: "Rit geaccepteerd",
        in_progress: "Rit gestart",
        completed: "Rit voltooid",
        cancelled: "Rit geannuleerd",
      };
      
      toast.success(statusMessages[variables.status] || "Status bijgewerkt");
      if (variables.status === "in_progress") showRideStartHint(variables.rideId);
    },
    onError: (error) => {
      console.error("Error updating ride status:", error);
      toast.error("Fout bij bijwerken ritstatus");
    },
  });
};
