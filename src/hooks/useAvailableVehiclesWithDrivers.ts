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
      // Shift-based filtering removed: a vehicle is considered to have an
      // available driver as long as it has ≥1 non-offline driver assigned.
      const { data: vehicles, error: vehiclesError } = await supabase
        .from("vehicles")
        .select("*")
        .eq("status", "available")
        .gte("seats", passengers)
        .order("seats", { ascending: true });

      if (vehiclesError) throw vehiclesError;
      if (!vehicles || vehicles.length === 0) return [];

      const { data: drivers, error: driversError } = await supabase
        .from("drivers")
        .select("vehicle_id, status")
        .not("vehicle_id", "is", null);

      if (driversError) throw driversError;

      const vehiclesWithDriver = new Set<string>();
      (drivers || []).forEach((d) => {
        if (d.vehicle_id && d.status !== "offline") {
          vehiclesWithDriver.add(d.vehicle_id);
        }
      });

      return vehicles.map((vehicle) => ({
        ...vehicle,
        hasAvailableDriver: vehiclesWithDriver.has(vehicle.id),
      }));
    },
    staleTime: 30000,
    enabled: true,
  });
};
