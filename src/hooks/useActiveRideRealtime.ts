import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type RideRow = Database["public"]["Tables"]["rides"]["Row"];

interface UseActiveRideRealtimeResult {
  ride: Partial<RideRow> | null;
  isLoading: boolean;
  error: Error | null;
}

export function useActiveRideRealtime(rideId: string | null): UseActiveRideRealtimeResult {
  const [ride, setRide] = useState<Partial<RideRow> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!rideId) {
      setRide(null);
      return;
    }

    setIsLoading(true);

    // Initial fetch
    const fetchRide = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from("rides")
          .select("id, status, started_at, waiting_cost, actual_waiting_minutes, estimated_distance_km, estimated_duration_minutes, price")
          .eq("id", rideId)
          .single();

        if (fetchError) throw fetchError;
        setRide(data);
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Failed to fetch ride"));
      } finally {
        setIsLoading(false);
      }
    };

    fetchRide();

    // Subscribe to realtime updates
    const channel = supabase
      .channel(`ride-meter-${rideId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rides",
          filter: `id=eq.${rideId}`,
        },
        (payload) => {
          setRide((prev) => ({
            ...prev,
            ...payload.new,
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [rideId]);

  return { ride, isLoading, error };
}

export default useActiveRideRealtime;
