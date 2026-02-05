import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { sendCustomerEmail } from "@/hooks/useBookingEmail";
import type { CustomerRide } from "@/components/rides/CustomerRideCard";

interface RideFromDB {
  id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  price: number | null;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  driver_id: string | null;
  started_at: string | null;
  estimated_distance_km: number | null;
  estimated_duration_minutes: number | null;
  actual_waiting_minutes: number | null;
  waiting_cost: number | null;
}

const mapRideToCustomerRide = (ride: RideFromDB): CustomerRide => ({
  id: ride.id,
  pickupLocation: ride.pickup_location,
  dropoffLocation: ride.dropoff_location,
  pickupTime: ride.pickup_time,
  price: ride.price || 0,
  status: ride.status,
  driverId: ride.driver_id,
  startedAt: ride.started_at,
  estimatedDistanceKm: ride.estimated_distance_km,
  estimatedDurationMinutes: ride.estimated_duration_minutes,
  actualWaitingMinutes: ride.actual_waiting_minutes,
  waitingCost: ride.waiting_cost,
});

export const useCustomerRides = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["customer-rides", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("rides")
        .select("id, pickup_location, dropoff_location, pickup_time, price, status, driver_id, started_at, estimated_distance_km, estimated_duration_minutes, actual_waiting_minutes, waiting_cost")
        .eq("customer_id", user.id)
        .order("pickup_time", { ascending: false });

      if (error) {
        console.error("Error fetching customer rides:", error);
        throw error;
      }

      return (data || []).map(mapRideToCustomerRide);
    },
    enabled: !!user,
  });
};

export const useUpdateCustomerRide = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (ride: CustomerRide) => {
      const { error } = await supabase
        .from("rides")
        .update({
          pickup_location: ride.pickupLocation,
          dropoff_location: ride.dropoffLocation,
          pickup_time: ride.pickupTime,
          updated_at: new Date().toISOString(),
        })
        .eq("id", ride.id)
        .eq("customer_id", user?.id);

      if (error) throw error;
      return ride;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-rides"] });
      toast.success("Rit succesvol bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating ride:", error);
      toast.error("Kon rit niet bijwerken");
    },
  });
};

export const useCancelCustomerRide = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (rideId: string) => {
      const { error } = await supabase
        .from("rides")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        })
        .eq("id", rideId)
        .eq("customer_id", user?.id);

      if (error) throw error;
      return rideId;
    },
    onSuccess: (rideId) => {
      queryClient.invalidateQueries({ queryKey: ["customer-rides"] });
      toast.success("Rit succesvol geannuleerd");
      
      // Send cancellation email
      sendCustomerEmail({ type: "booking_cancelled", ride_id: rideId });
    },
    onError: (error) => {
      console.error("Error cancelling ride:", error);
      toast.error("Kon rit niet annuleren");
    },
  });
};
