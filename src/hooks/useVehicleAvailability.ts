import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface DriverAvailability {
  id: string;
  driver_id: string;
  day_of_week: number | null;
  start_time: string;
  end_time: string;
  is_recurring: boolean;
  specific_date: string | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface AvailabilitySlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

// Get all driver IDs for a vehicle
const getDriverIdsForVehicle = async (vehicleId: string): Promise<string[]> => {
  const { data, error } = await supabase
    .from("drivers")
    .select("id")
    .eq("vehicle_id", vehicleId);

  if (error) throw error;
  return (data || []).map((d) => d.id);
};

// Get availability for a vehicle (combines all drivers' availability)
export const useVehicleAvailability = (vehicleId: string | null) => {
  return useQuery({
    queryKey: ["vehicle-availability", vehicleId],
    queryFn: async (): Promise<DriverAvailability[]> => {
      if (!vehicleId) return [];

      // Get all drivers for this vehicle
      const driverIds = await getDriverIdsForVehicle(vehicleId);
      if (driverIds.length === 0) return [];

      // Get availability for the first driver (they should all have the same schedule per vehicle)
      const { data, error } = await supabase
        .from("driver_availability")
        .select("*")
        .eq("driver_id", driverIds[0])
        .eq("is_recurring", true)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!vehicleId,
  });
};

// Set availability for all drivers of a vehicle
export const useSetVehicleAvailability = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      vehicleId,
      slots,
    }: {
      vehicleId: string;
      slots: AvailabilitySlot[];
    }) => {
      // Get all drivers for this vehicle
      const driverIds = await getDriverIdsForVehicle(vehicleId);
      
      if (driverIds.length === 0) {
        throw new Error("Geen chauffeurs toegewezen aan deze wagen");
      }

      // Delete existing recurring slots for all drivers of this vehicle
      for (const driverId of driverIds) {
        await supabase
          .from("driver_availability")
          .delete()
          .eq("driver_id", driverId)
          .eq("is_recurring", true);
      }

      // Insert new slots for all drivers
      if (slots.length > 0) {
        const inserts = driverIds.flatMap((driverId) =>
          slots.map((slot) => ({
            driver_id: driverId,
            day_of_week: slot.dayOfWeek,
            start_time: slot.startTime,
            end_time: slot.endTime,
            is_available: slot.isAvailable,
            is_recurring: true,
          }))
        );

        const { error } = await supabase
          .from("driver_availability")
          .insert(inserts);

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicle-availability"] });
      queryClient.invalidateQueries({ queryKey: ["driver-availability"] });
      queryClient.invalidateQueries({ queryKey: ["available-drivers"] });
      toast.success("Beschikbaarheid opgeslagen voor alle chauffeurs van deze wagen");
    },
    onError: (error: Error) => {
      console.error("Error setting availability:", error);
      toast.error(error.message || "Fout bij opslaan beschikbaarheid");
    },
  });
};

// Get drivers for a vehicle (for display purposes)
export const useVehicleDrivers = (vehicleId: string | null) => {
  return useQuery({
    queryKey: ["vehicle-drivers", vehicleId],
    queryFn: async () => {
      if (!vehicleId) return [];

      const { data, error } = await supabase
        .from("drivers")
        .select(`
          id,
          status,
          profile:profiles(full_name, email)
        `)
        .eq("vehicle_id", vehicleId);

      if (error) throw error;
      return data || [];
    },
    enabled: !!vehicleId,
  });
};
