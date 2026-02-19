import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function useCorporatePremium() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["corporate-premium", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("corporate_premium_status")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  return {
    isPremium: data?.is_premium ?? false,
    monthlyRideCount: data?.monthly_ride_count ?? 0,
    premiumSince: data?.premium_since,
    isLoading,
  };
}
