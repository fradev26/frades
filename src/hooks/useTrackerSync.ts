import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useTrackerSync = () =>
  useQuery({
    queryKey: ["tracker-sync"],
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("revenue_syncs").select("last_success_at, last_error").eq("source", "apex_tracker").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/** Fetches the paid Tracker invoices now instead of waiting for the hourly run. */
export const syncTrackerRevenue = async () => {
  const { error } = await supabase.functions.invoke("sync-tracker-revenue");
  if (error) throw error;
};
