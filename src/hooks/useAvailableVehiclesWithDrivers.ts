import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface Vehicle {
  id: string;
  model: string;
  brand: string | null;
  seats: number;
  status: string;
  color: string | null;
  image_url: string | null;
  hasAvailableDriver: boolean;
}

/**
 * Helper function to normalize time to HH:MM format for comparison
 */
const normalizeTime = (time: string): string => {
  // Handle "24:00" or "24:00:00" as end of day
  if (time.startsWith("24:")) {
    return "23:59";
  }
  // Take only HH:MM part
  return time.substring(0, 5);
};

/**
 * Helper function to convert time string to minutes since midnight for comparison
 */
const timeToMinutes = (time: string): number => {
  const normalized = normalizeTime(time);
  const [hours, minutes] = normalized.split(":").map(Number);
  return hours * 60 + minutes;
};

/**
 * Check if a given time falls within a slot
 */
const isTimeInSlot = (time: string, startTime: string, endTime: string): boolean => {
  const timeMinutes = timeToMinutes(time);
  const startMinutes = timeToMinutes(startTime);
  
  // Handle "24:00" as end of day (23:59 + 1 = 1440 minutes)
  let endMinutes = timeToMinutes(endTime);
  if (endTime.startsWith("24:")) {
    endMinutes = 24 * 60; // 1440 minutes
  }
  
  return timeMinutes >= startMinutes && timeMinutes < endMinutes;
};

/**
 * Hook to fetch vehicles with driver availability check
 * Returns only vehicles that have at least one driver available at the given time
 */
export const useAvailableVehiclesWithDrivers = (
  date: string | null,
  time: string | null,
  passengers: number
) => {
  return useQuery({
    queryKey: ["available-vehicles-with-drivers", date, time, passengers],
    queryFn: async (): Promise<Vehicle[]> => {
      if (!date || !time) {
        // If no date/time, return all available vehicles
        const { data, error } = await supabase
          .from("vehicles")
          .select("*")
          .eq("status", "available")
          .gte("seats", passengers)
          .order("seats", { ascending: true });

        if (error) throw error;
        return (data || []).map(v => ({ ...v, hasAvailableDriver: true }));
      }

      const pickupDate = new Date(`${date}T${time}`);
      const dayOfWeek = pickupDate.getDay(); // 0 = Sunday

      // Get all available vehicles with enough seats
      const { data: vehicles, error: vehiclesError } = await supabase
        .from("vehicles")
        .select("*")
        .eq("status", "available")
        .gte("seats", passengers)
        .order("seats", { ascending: true });

      if (vehiclesError) throw vehiclesError;
      if (!vehicles || vehicles.length === 0) return [];

      // Get all drivers with their vehicle assignments
      const { data: drivers, error: driversError } = await supabase
        .from("drivers")
        .select("id, vehicle_id")
        .not("vehicle_id", "is", null);

      if (driversError) throw driversError;

      // Get recurring availability for this day of week
      const { data: availability, error: availError } = await supabase
        .from("driver_availability")
        .select("driver_id, start_time, end_time, is_available")
        .eq("day_of_week", dayOfWeek)
        .eq("is_recurring", true)
        .eq("is_available", true);

      if (availError) throw availError;

      // Get exceptions for this specific date
      const { data: exceptions, error: exceptError } = await supabase
        .from("driver_availability")
        .select("driver_id, start_time, end_time, is_available")
        .eq("specific_date", date)
        .eq("is_recurring", false);

      if (exceptError) throw exceptError;

      // Build a set of driver IDs that are available at this time
      const availableDriverIds = new Set<string>();

      // Check recurring availability
      (availability || []).forEach((slot) => {
        if (isTimeInSlot(time, slot.start_time, slot.end_time)) {
          availableDriverIds.add(slot.driver_id);
        }
      });

      // Apply exceptions (can override recurring)
      (exceptions || []).forEach((exc) => {
        if (isTimeInSlot(time, exc.start_time, exc.end_time)) {
          if (exc.is_available) {
            availableDriverIds.add(exc.driver_id);
          } else {
            availableDriverIds.delete(exc.driver_id);
          }
        }
      });

      // Build a set of vehicle IDs that have at least one available driver
      const vehiclesWithAvailableDriver = new Set<string>();
      (drivers || []).forEach((driver) => {
        if (availableDriverIds.has(driver.id) && driver.vehicle_id) {
          vehiclesWithAvailableDriver.add(driver.vehicle_id);
        }
      });

      // Return vehicles with availability status
      return vehicles.map((vehicle) => ({
        ...vehicle,
        hasAvailableDriver: vehiclesWithAvailableDriver.has(vehicle.id),
      }));
    },
    staleTime: 30000, // Cache for 30 seconds
    enabled: true,
  });
};
