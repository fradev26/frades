import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentDriver } from "./useCurrentDriver";
import { useAuth } from "./useAuth";

export interface WaybillRide {
  id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  started_at: string | null;
  completed_at: string | null;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  price: number | null;
  payment_method: string | null;
  estimated_distance_km: number | null;
  estimated_duration_minutes: number | null;
  customer_name: string | null;
  notes: string | null;
  vehicle: {
    id: string;
    license_plate: string;
    model: string;
    brand: string | null;
    seats: number;
  } | null;
  driver: {
    id: string;
    profile: { full_name: string | null } | null;
  } | null;
}

const SELECT = `
  id,
  pickup_location,
  dropoff_location,
  pickup_time,
  started_at,
  completed_at,
  status,
  price,
  payment_method,
  estimated_distance_km,
  estimated_duration_minutes,
  customer_name,
  notes,
  vehicle:vehicles!rides_vehicle_id_fkey(id, license_plate, model, brand, seats),
  driver:drivers!rides_driver_id_fkey(
    id,
    profile:profiles!drivers_profile_id_fkey(full_name)
  )
`;

export const useWaybillRide = () => {
  const { user } = useAuth();
  const userId = user?.id;
  const { data: currentDriver } = useCurrentDriver();
  const driverId = currentDriver?.id;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["waybill-ride", userId, driverId],
    enabled: !!userId && !!driverId,
    refetchInterval: 15000,
    queryFn: async (): Promise<WaybillRide | null> => {
      if (!driverId) return null;

      // Active ride for THIS driver only
      const { data: active, error: activeErr } = await supabase
        .from("rides")
        .select(SELECT)
        .eq("driver_id", driverId)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (activeErr && activeErr.code !== "PGRST116") throw activeErr;
      if (active) return active as unknown as WaybillRide;

      // Fallback: most recent completed ride for THIS driver only
      const { data: completed, error: completedErr } = await supabase
        .from("rides")
        .select(SELECT)
        .eq("driver_id", driverId)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (completedErr && completedErr.code !== "PGRST116") throw completedErr;
      return (completed as unknown as WaybillRide) ?? null;
    },
  });

  useEffect(() => {
    if (!driverId) return;
    const channel = supabase
      .channel(`waybill-driver-${driverId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "rides",
          filter: `driver_id=eq.${driverId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["waybill-ride", userId, driverId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [driverId, userId, queryClient]);

  return query;
};
