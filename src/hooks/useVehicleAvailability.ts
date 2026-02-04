import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { handleRideReassignment } from "./useRideReassignment";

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

export interface DriverWithAvailability {
  driverId: string;
  driverName: string;
  driverEmail: string;
  availability: DriverAvailability[];
}

// Driver color palette
export const DRIVER_COLORS = [
  { bg: "bg-blue-500", hover: "hover:bg-blue-400", text: "text-blue-500", hex: "#3b82f6" },
  { bg: "bg-emerald-500", hover: "hover:bg-emerald-400", text: "text-emerald-500", hex: "#10b981" },
  { bg: "bg-orange-500", hover: "hover:bg-orange-400", text: "text-orange-500", hex: "#f97316" },
  { bg: "bg-purple-500", hover: "hover:bg-purple-400", text: "text-purple-500", hex: "#a855f7" },
  { bg: "bg-pink-500", hover: "hover:bg-pink-400", text: "text-pink-500", hex: "#ec4899" },
  { bg: "bg-cyan-500", hover: "hover:bg-cyan-400", text: "text-cyan-500", hex: "#06b6d4" },
];

// Get all drivers with their availability for a vehicle
export const useVehicleDriversAvailability = (vehicleId: string | null) => {
  return useQuery({
    queryKey: ["vehicle-drivers-availability", vehicleId],
    queryFn: async (): Promise<DriverWithAvailability[]> => {
      if (!vehicleId) return [];

      // Get all drivers for this vehicle with their profiles
      const { data: drivers, error: driversError } = await supabase
        .from("drivers")
        .select(`
          id,
          profile:profiles(full_name, email)
        `)
        .eq("vehicle_id", vehicleId);

      if (driversError) throw driversError;
      if (!drivers || drivers.length === 0) return [];

      // Get availability for all drivers
      const driverIds = drivers.map((d) => d.id);
      const { data: availability, error: availError } = await supabase
        .from("driver_availability")
        .select("*")
        .in("driver_id", driverIds)
        .eq("is_recurring", true)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true });

      if (availError) throw availError;

      // Map availability to each driver
      return drivers.map((driver) => ({
        driverId: driver.id,
        driverName: driver.profile?.full_name || "Onbekend",
        driverEmail: driver.profile?.email || "",
        availability: (availability || []).filter((a) => a.driver_id === driver.id),
      }));
    },
    enabled: !!vehicleId,
  });
};

// Get all driver IDs for a vehicle
const getDriverIdsForVehicle = async (vehicleId: string): Promise<string[]> => {
  const { data, error } = await supabase
    .from("drivers")
    .select("id")
    .eq("vehicle_id", vehicleId);

  if (error) throw error;
  return (data || []).map((d) => d.id);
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

      // First, handle ride reassignment for conflicting rides
      const reassignmentSlots = slots.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
      }));
      
      const reassignmentResult = await handleRideReassignment(vehicleId, reassignmentSlots);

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

      return reassignmentResult;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["vehicle-drivers-availability"] });
      queryClient.invalidateQueries({ queryKey: ["driver-availability"] });
      queryClient.invalidateQueries({ queryKey: ["available-drivers"] });
      queryClient.invalidateQueries({ queryKey: ["rides"] });
      queryClient.invalidateQueries({ queryKey: ["admin-rides"] });
      
      if (result && result.conflictingRides.length > 0) {
        // Toast already shown by handleRideReassignment
        toast.success("Beschikbaarheid opgeslagen");
      } else {
        toast.success("Beschikbaarheid opgeslagen voor alle chauffeurs van deze wagen");
      }
    },
    onError: (error: Error) => {
      console.error("Error setting availability:", error);
      toast.error(error.message || "Fout bij opslaan beschikbaarheid");
    },
  });
};

// Set availability per driver (for individual driver editing)
export const useSetVehicleAvailabilityPerDriver = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      vehicleId,
      driverSlots,
    }: {
      vehicleId: string;
      driverSlots: { driverId: string; slots: AvailabilitySlot[] }[];
    }) => {
      if (driverSlots.length === 0) {
        throw new Error("Geen chauffeurs om op te slaan");
      }

      // Calculate combined slots for ride reassignment (union of all driver slots)
      const combinedSlotMap = new Map<string, { dayOfWeek: number; startTime: string; endTime: string }>();
      
      driverSlots.forEach(({ slots }) => {
        slots.forEach((slot) => {
          const key = `${slot.dayOfWeek}-${slot.startTime}-${slot.endTime}`;
          if (!combinedSlotMap.has(key)) {
            combinedSlotMap.set(key, {
              dayOfWeek: slot.dayOfWeek,
              startTime: slot.startTime,
              endTime: slot.endTime,
            });
          }
        });
      });
      
      const reassignmentSlots = Array.from(combinedSlotMap.values());
      await handleRideReassignment(vehicleId, reassignmentSlots);

      // Update each driver's availability
      for (const { driverId, slots } of driverSlots) {
        // Delete existing recurring slots for this driver
        await supabase
          .from("driver_availability")
          .delete()
          .eq("driver_id", driverId)
          .eq("is_recurring", true);

        // Insert new slots
        if (slots.length > 0) {
          const inserts = slots.map((slot) => ({
            driver_id: driverId,
            day_of_week: slot.dayOfWeek,
            start_time: slot.startTime,
            end_time: slot.endTime,
            is_available: slot.isAvailable,
            is_recurring: true,
          }));

          const { error } = await supabase
            .from("driver_availability")
            .insert(inserts);

          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicle-drivers-availability"] });
      queryClient.invalidateQueries({ queryKey: ["driver-availability"] });
      queryClient.invalidateQueries({ queryKey: ["available-drivers"] });
      queryClient.invalidateQueries({ queryKey: ["rides"] });
      queryClient.invalidateQueries({ queryKey: ["admin-rides"] });
      toast.success("Beschikbaarheid opgeslagen");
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
