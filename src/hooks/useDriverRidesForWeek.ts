import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentDriver } from "./useCurrentDriver";
import { startOfWeek, endOfWeek, addDays } from "date-fns";
import { DriverRide } from "./useDriverRides";

export const useDriverRidesForWeek = (weekStart: Date) => {
  const { data: currentDriver } = useCurrentDriver();

  // Calculate week boundaries (Monday to Sunday)
  const weekStartDate = startOfWeek(weekStart, { weekStartsOn: 1 });
  const weekEndDate = endOfWeek(weekStart, { weekStartsOn: 1 });

  return useQuery({
    queryKey: ["driver-rides-week", currentDriver?.vehicle_id, currentDriver?.id, weekStartDate.toISOString()],
    queryFn: async (): Promise<DriverRide[]> => {
      if (!currentDriver?.vehicle_id) {
        return [];
      }

      // No shift-based filtering: drivers always see every ride for their vehicle.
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
        .gte("pickup_time", weekStartDate.toISOString())
        .lte("pickup_time", weekEndDate.toISOString())
        .neq("status", "cancelled")
        .order("pickup_time", { ascending: true });

      if (error) throw error;

      return (data || []).map((ride) => ({
        ...ride,
        customer_preferences: null,
        vehicle: ride.vehicle || null,
      })) as DriverRide[];
    },
    enabled: !!currentDriver?.vehicle_id,
    refetchInterval: 30000,
  });
};

// Format date as local YYYY-MM-DD (avoids UTC shift from toISOString)
const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Helper to group rides by day
export const groupRidesByDay = (rides: DriverRide[], weekStart: Date) => {
  const weekStartDate = startOfWeek(weekStart, { weekStartsOn: 1 });
  const days: Record<string, DriverRide[]> = {};

  // Initialize all 7 days
  for (let i = 0; i < 7; i++) {
    const day = addDays(weekStartDate, i);
    days[formatLocalDate(day)] = [];
  }

  // Group rides by day using local date
  rides.forEach((ride) => {
    const rideDate = formatLocalDate(new Date(ride.pickup_time));
    if (days[rideDate]) {
      days[rideDate].push(ride);
    }
  });

  return days;
};
