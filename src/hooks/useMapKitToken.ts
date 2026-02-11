import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useMapKitToken() {
  return useQuery({
    queryKey: ["mapkit-token"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("mapkit-token");
      if (error) throw error;
      return data.token as string;
    },
    staleTime: 25 * 60 * 1000, // refresh before 30min expiry
    refetchInterval: 25 * 60 * 1000,
  });
}
