import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function useBusinessRides() {
  const { user, isBusinessRider, businessOwnerId, isBusinessAccount } = useAuth();

  const { data: rides = [], isLoading, refetch } = useQuery({
    queryKey: ["business-rides", user?.id, isBusinessRider, businessOwnerId],
    enabled: !!user,
    queryFn: async () => {
      if (isBusinessRider && !isBusinessAccount) {
        // Rider: only own rides with invoice payment
        const { data, error } = await supabase
          .from("rides")
          .select("*")
          .eq("customer_id", user!.id)
          .eq("payment_method", "invoice")
          .order("pickup_time", { ascending: false });
        if (error) throw error;
        return data ?? [];
      } else {
        // Manager: own rides + rides from riders (via business_account_id)
        const { data, error } = await supabase
          .from("rides")
          .select("*")
          .eq("payment_method", "invoice")
          .or(`customer_id.eq.${user!.id},business_account_id.eq.${user!.id}`)
          .order("pickup_time", { ascending: false });
        if (error) throw error;
        return data ?? [];
      }
    },
  });

  const upcoming = rides.filter(r => ["pending", "accepted"].includes(r.status));
  const inProgress = rides.filter(r => r.status === "in_progress");
  const completed = rides.filter(r => ["completed", "cancelled"].includes(r.status));

  return { rides, upcoming, inProgress, completed, isLoading, refetch };
}
