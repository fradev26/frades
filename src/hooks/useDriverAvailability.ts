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

export const useDriverAvailability = (driverId: string | null) => {
  return useQuery({
    queryKey: ["driver-availability", driverId],
    queryFn: async (): Promise<DriverAvailability[]> => {
      if (!driverId) return [];
      
      const { data, error } = await supabase
        .from("driver_availability")
        .select("*")
        .eq("driver_id", driverId)
        .eq("is_recurring", true)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!driverId,
  });
};

export const useDriverExceptions = (driverId: string | null, startDate: string, endDate: string) => {
  return useQuery({
    queryKey: ["driver-exceptions", driverId, startDate, endDate],
    queryFn: async (): Promise<DriverAvailability[]> => {
      if (!driverId) return [];
      
      const { data, error } = await supabase
        .from("driver_availability")
        .select("*")
        .eq("driver_id", driverId)
        .eq("is_recurring", false)
        .gte("specific_date", startDate)
        .lte("specific_date", endDate)
        .order("specific_date", { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!driverId,
  });
};

export const useAvailableDrivers = (date: string, time: string) => {
  return useQuery({
    queryKey: ["available-drivers", date, time],
    queryFn: async () => {
      const dayOfWeek = new Date(date).getDay();
      
      // Get all drivers
      const { data: drivers, error: driversError } = await supabase
        .from("drivers")
        .select(`
          id,
          profile:profiles(full_name),
          vehicle:vehicles(id, license_plate, model)
        `);

      if (driversError) throw driversError;

      // Get recurring availability for this day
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

      // Check which drivers are available
      const availableDriverIds = new Set<string>();
      
      (availability || []).forEach(slot => {
        if (time >= slot.start_time && time <= slot.end_time) {
          availableDriverIds.add(slot.driver_id);
        }
      });

      // Apply exceptions (can override recurring)
      (exceptions || []).forEach(exc => {
        if (time >= exc.start_time && time <= exc.end_time) {
          if (exc.is_available) {
            availableDriverIds.add(exc.driver_id);
          } else {
            availableDriverIds.delete(exc.driver_id);
          }
        }
      });

      return (drivers || []).map(driver => ({
        ...driver,
        isAvailable: availableDriverIds.has(driver.id),
      }));
    },
    enabled: !!date && !!time,
  });
};

export const useSetDriverAvailability = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      driverId, 
      slots 
    }: { 
      driverId: string; 
      slots: AvailabilitySlot[];
    }) => {
      // Delete existing recurring slots
      await supabase
        .from("driver_availability")
        .delete()
        .eq("driver_id", driverId)
        .eq("is_recurring", true);

      // Insert new slots
      if (slots.length > 0) {
        const inserts = slots.map(slot => ({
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
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-availability"] });
      queryClient.invalidateQueries({ queryKey: ["available-drivers"] });
      toast.success("Beschikbaarheid opgeslagen");
    },
    onError: (error) => {
      console.error("Error setting availability:", error);
      toast.error("Fout bij opslaan beschikbaarheid");
    },
  });
};

export const useAddException = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      driverId,
      date,
      startTime,
      endTime,
      isAvailable,
    }: {
      driverId: string;
      date: string;
      startTime: string;
      endTime: string;
      isAvailable: boolean;
    }) => {
      const { error } = await supabase
        .from("driver_availability")
        .insert({
          driver_id: driverId,
          specific_date: date,
          start_time: startTime,
          end_time: endTime,
          is_available: isAvailable,
          is_recurring: false,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-exceptions"] });
      queryClient.invalidateQueries({ queryKey: ["available-drivers"] });
      toast.success("Uitzondering toegevoegd");
    },
    onError: (error) => {
      console.error("Error adding exception:", error);
      toast.error("Fout bij toevoegen uitzondering");
    },
  });
};
