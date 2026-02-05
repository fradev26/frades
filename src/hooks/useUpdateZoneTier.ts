import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ZonePricingTier } from "./useZonePricingTiers";

export type ZoneTierUpdate = Partial<Omit<ZonePricingTier, "id" | "created_at" | "updated_at">> & { id: string };

export const useUpdateZoneTier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: ZoneTierUpdate) => {
      const { data, error } = await supabase
        .from("zone_pricing_tiers")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["zone-pricing-tiers"] });
      toast.success("Zone tier bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating zone tier:", error);
      toast.error("Fout bij bijwerken zone tier");
    },
  });
};
