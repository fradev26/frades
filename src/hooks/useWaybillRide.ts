import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentDriver } from "./useCurrentDriver";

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
  const { data: currentDriver } = useCurrentDriver();
  const vehicleId = currentDriver?.vehicle_id;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["waybill-ride", vehicleId],
    enabled: !!vehicleId,
    refetchInterval: 15000,
    queryFn: async (): Promise<WaybillRide | null> => {
      if (!vehicleId) return null;

      // Try active ride first
      const { data: active, error: activeErr } = await supabase
        .from("rides")
        .select(SELECT)
        .eq("vehicle_id", vehicleId)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (activeErr && activeErr.code !== "PGRST116") throw activeErr;
      if (active) return active as unknown as WaybillRide;

      // Fallback: most recent completed
      const { data: completed, error: completedErr } = await supabase
        .from("rides")
        .select(SELECT)
        .eq("vehicle_id", vehicleId)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (completedErr && completedErr.code !== "PGRST116") throw completedErr;
      return (completed as unknown as WaybillRide) ?? null;
    },
  });

  useEffect(() => {
    if (!vehicleId) return;
    const channel = supabase
      .channel(`waybill-${vehicleId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "rides",
          filter: `vehicle_id=eq.${vehicleId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["waybill-ride", vehicleId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [vehicleId, queryClient]);

  return query;
};
