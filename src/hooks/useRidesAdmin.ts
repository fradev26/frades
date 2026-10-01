import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { sendCustomerEmail } from "@/hooks/useBookingEmail";

export type Ride = Tables<"rides">;
export type RideUpdate = TablesUpdate<"rides">;

export interface RideWithDetails extends Ride {
  driver?: {
    id: string;
    profile: {
      full_name: string | null;
    } | null;
  } | null;
  vehicle?: {
    id: string;
    license_plate: string;
    model: string;
  } | null;
  customer?: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
}

export interface RidesFilter {
  startDate?: string;
  endDate?: string;
  driverId?: string;
  vehicleId?: string;
  status?: string;
  customerId?: string;
  paymentMethod?: string;
  minPrice?: number;
  maxPrice?: number;
}

export const useRidesAdmin = (filters?: RidesFilter) => {
  return useQuery({
    queryKey: ["rides-admin", filters],
    queryFn: async (): Promise<RideWithDetails[]> => {
      let query = supabase
        .from("rides")
        .select(`
          *,
          driver:drivers!rides_driver_id_fkey(
            id,
            profile:profiles!drivers_profile_id_fkey(full_name)
          ),
          vehicle:vehicles!rides_vehicle_id_fkey(id, license_plate, model)
        `)
        .order("pickup_time", { ascending: false });

      if (filters?.startDate) {
        query = query.gte("pickup_time", filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte("pickup_time", filters.endDate);
      }
      if (filters?.driverId) {
        query = query.eq("driver_id", filters.driverId);
      }
      if (filters?.vehicleId) {
        query = query.eq("vehicle_id", filters.vehicleId);
      }
      if (filters?.status && (filters.status === "pending" || filters.status === "accepted" || filters.status === "in_progress" || filters.status === "completed" || filters.status === "cancelled")) {
        query = query.eq("status", filters.status);
      }
      if (filters?.customerId) {
        query = query.eq("customer_id", filters.customerId);
      }
      if (filters?.paymentMethod && (filters.paymentMethod === "wallet" || filters.paymentMethod === "stripe" || filters.paymentMethod === "cash" || filters.paymentMethod === "invoice")) {
        query = query.eq("payment_method", filters.paymentMethod);
      }
      if (filters?.minPrice) {
        query = query.gte("price", filters.minPrice);
      }
      if (filters?.maxPrice) {
        query = query.lte("price", filters.maxPrice);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      // Transform the data to flatten relationships
      return (data || []).map(ride => {
        const driverData = ride.driver as unknown as { id: string; profile: { full_name: string | null } | null } | null;
        return {
          ...ride,
          driver: driverData,
          customer: undefined, // Remove customer from select, will fetch separately if needed
        } as RideWithDetails;
      });
    },
  });
};

export const useRidesByDate = (date: string) => {
  return useQuery({
    queryKey: ["rides-by-date", date],
    queryFn: async (): Promise<RideWithDetails[]> => {
      const startOfDay = `${date}T00:00:00`;
      const endOfDay = `${date}T23:59:59`;

      const { data, error } = await supabase
        .from("rides")
        .select(`
          *,
          driver:drivers(
            id,
            profile:profiles(full_name)
          ),
          vehicle:vehicles(id, license_plate, model)
        `)
        .gte("pickup_time", startOfDay)
        .lte("pickup_time", endOfDay)
        .order("pickup_time", { ascending: true });

      if (error) throw error;
      
      return (data || []).map(ride => ({
        ...ride,
        driver: ride.driver?.[0] || null,
      }));
    },
    enabled: !!date,
  });
};

export const useUpdateRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...ride }: RideUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("rides")
        .update(ride)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["rides-admin"] });
      queryClient.invalidateQueries({ queryKey: ["rides-by-date"] });
      toast.success("Rit bijgewerkt");
      
      // Send update email to customer
      if (data.customer_id || data.customer_email) {
        sendCustomerEmail({ type: "booking_updated", ride_id: data.id });
      }
    },
    onError: (error) => {
      console.error("Error updating ride:", error);
      toast.error("Fout bij bijwerken rit");
    },
  });
};

export const useAssignDriver = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ rideId, driverId, vehicleId }: { 
      rideId: string; 
      driverId: string;
      vehicleId?: string;
    }) => {
      const updateData: RideUpdate = { driver_id: driverId };
      if (vehicleId) {
        updateData.vehicle_id = vehicleId;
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
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["rides-admin"] });
      queryClient.invalidateQueries({ queryKey: ["rides-by-date"] });
      toast.success("Chauffeur toegewezen");
      
      // Send driver assigned email to customer
      if (data.customer_id || data.customer_email) {
        sendCustomerEmail({ type: "driver_assigned", ride_id: data.id });
      }
    },
    onError: (error) => {
      console.error("Error assigning driver:", error);
      toast.error("Fout bij toewijzen chauffeur");
    },
  });
};

export const useCancelRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (rideId: string) => {
      const { data, error } = await supabase
        .from("rides")
        .update({ status: "cancelled" })
        .eq("id", rideId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rides-admin"] });
      queryClient.invalidateQueries({ queryKey: ["rides-by-date"] });
      toast.success("Rit geannuleerd");
    },
    onError: (error) => {
      console.error("Error cancelling ride:", error);
      toast.error("Fout bij annuleren rit");
    },
  });
};

export const useDeleteRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (rideId: string) => {
      const { error } = await supabase
        .from("rides")
        .delete()
        .eq("id", rideId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rides-admin"] });
      queryClient.invalidateQueries({ queryKey: ["rides-by-date"] });
      toast.success("Rit verwijderd");
    },
    onError: (error) => {
      console.error("Error deleting ride:", error);
      const pgError = error as { code?: string; message?: string; details?: string };
      const isChironFk =
        pgError.code === "23503" &&
        (pgError.message?.includes("chiron_outbox_ride_id_fkey") ||
          pgError.details?.includes("chiron_outbox_ride_id_fkey") ||
          !pgError.message?.includes("chiron_outbox_ride_id_fkey") === false);
      if (isChironFk) {
        toast.error("Rit kan niet verwijderd worden", {
          description:
            "Deze rit is gemeld aan Chiron (Vlaamse overheid) en moet bewaard blijven. Annuleer de rit in plaats van ze te verwijderen.",
        });
      } else {
        toast.error("Fout bij verwijderen rit");
      }
    },
  });
};
