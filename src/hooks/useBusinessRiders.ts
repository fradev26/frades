import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export function useBusinessRiders() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: riders = [], isLoading } = useQuery({
    queryKey: ["business-riders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_riders")
        .select("*, rider_profile:profiles!business_riders_rider_user_id_fkey(full_name, email, phone)")
        .eq("business_owner_id", user!.id)
        .order("invited_at", { ascending: false });

      if (error) throw error;
      return data ?? [];
    },
  });

  const revokeRider = useMutation({
    mutationFn: async (riderId: string) => {
      const { error } = await supabase
        .from("business_riders")
        .update({ status: "revoked" })
        .eq("id", riderId)
        .eq("business_owner_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-riders"] });
      toast.success("Medewerker gedeactiveerd");
    },
    onError: () => {
      toast.error("Fout bij deactiveren");
    },
  });

  const reactivateRider = useMutation({
    mutationFn: async (riderId: string) => {
      const { error } = await supabase
        .from("business_riders")
        .update({ status: "active" })
        .eq("id", riderId)
        .eq("business_owner_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-riders"] });
      toast.success("Medewerker geheractiveerd");
    },
    onError: () => {
      toast.error("Fout bij heractiveren");
    },
  });

  const activeRiders = riders.filter((r: any) => r.status === "active");

  return { riders, activeRiders, isLoading, revokeRider, reactivateRider };
}
