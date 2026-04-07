import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentDriver } from "./useCurrentDriver";
import { startOfDay, endOfDay, addDays, format, getDay } from "date-fns";
import { toast } from "sonner";

/**
 * Check if a ride falls within a driver's availability slots.
 * A ride is visible if its pickup_time falls in a slot where the driver is available.
 */
const isRideInDriverAvailability = (
  ridePickupTime: string,
  availability: Array<{
    day_of_week: number | null;
    start_time: string;
    end_time: string;
    is_recurring: boolean | null;
    specific_date: string | null;
    is_available: boolean | null;
  }>
): boolean => {
  if (!availability || availability.length === 0) return true; // No availability set = show all

  const pickup = new Date(ridePickupTime);
  // JS getDay: 0=Sun, we need 0=Mon to match the DB convention
  const jsDow = getDay(pickup);
  const dow = jsDow === 0 ? 6 : jsDow - 1; // Convert: Mon=0 .. Sun=6
  const pickupTimeStr = `${String(pickup.getHours()).padStart(2, "0")}:${String(pickup.getMinutes()).padStart(2, "0")}:00`;
  const pickupDateStr = `${pickup.getFullYear()}-${String(pickup.getMonth() + 1).padStart(2, "0")}-${String(pickup.getDate()).padStart(2, "0")}`;

  return availability.some((slot) => {
    if (slot.is_available === false) return false;

    // Check specific date override first
    if (slot.specific_date) {
      if (slot.specific_date !== pickupDateStr) return false;
      return pickupTimeStr >= slot.start_time && pickupTimeStr < slot.end_time;
    }

    // Recurring slot
    if (slot.is_recurring && slot.day_of_week === dow) {
      return pickupTimeStr >= slot.start_time && pickupTimeStr < slot.end_time;
    }

    return false;
  });
};

export { isRideInDriverAvailability };

export interface DriverRide {
  id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  price: number | null;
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

  // Fetch this driver's availability slots
  const { data: driverAvailability } = useQuery({
    queryKey: ["driver-availability-slots", currentDriver?.id],
    queryFn: async () => {
      if (!currentDriver?.id) return [];
      const { data, error } = await supabase
        .from("driver_availability")
        .select("day_of_week, start_time, end_time, is_recurring, specific_date, is_available")
        .eq("driver_id", currentDriver.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!currentDriver?.id,
  });

  const query = useQuery({
    queryKey: ["driver-rides", currentDriver?.vehicle_id, currentDriver?.id, driverAvailability],
    queryFn: async (): Promise<DriverRide[]> => {
      if (!currentDriver?.vehicle_id) {
        return [];
      }

      // Get rides from today and future for the driver's assigned vehicle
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
        .gte("pickup_time", todayStart)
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

      // Filter rides: only show rides within this driver's availability
      const filtered = ridesWithPreferences.filter((ride) =>
        isRideInDriverAvailability(ride.pickup_time, driverAvailability || [])
      );

      return filtered;
    },
    enabled: !!currentDriver?.vehicle_id && driverAvailability !== undefined,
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

  const upcomingRides = rides.filter(ride => {
    const pickupTime = new Date(ride.pickup_time);
    return pickupTime > todayEnd;
  });

  const activeRide = rides.find(ride => ride.status === "in_progress") || null;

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
      } else if (status === "completed") {
        updateData.completed_at = new Date().toISOString();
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
      
      const statusMessages: Record<string, string> = {
        accepted: "Rit geaccepteerd",
        in_progress: "Rit gestart",
        completed: "Rit voltooid",
        cancelled: "Rit geannuleerd",
      };
      
      toast.success(statusMessages[variables.status] || "Status bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating ride status:", error);
      toast.error("Fout bij bijwerken ritstatus");
    },
  });
};
