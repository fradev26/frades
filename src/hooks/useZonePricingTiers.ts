import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ZonePricingTier {
  id: string;
  zone_number: number;
  zone_name: string;
  min_distance_km: number;
  max_distance_km: number | null;
  positioning_fee: number | null;
  minimum_fare: number | null;
  requires_quote: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ZonePricingTierUpdate {
  id: string;
  zone_name?: string;
  min_distance_km?: number;
  max_distance_km?: number | null;
  positioning_fee?: number | null;
  minimum_fare?: number | null;
  requires_quote?: boolean;
  is_active?: boolean;
}

export const useZonePricingTiers = () => {
  return useQuery({
    queryKey: ["zone-pricing-tiers"],
    queryFn: async (): Promise<ZonePricingTier[]> => {
      const { data, error } = await supabase
        .from("zone_pricing_tiers")
        .select("*")
        .order("zone_number", { ascending: true });

      if (error) throw error;
      return (data || []) as ZonePricingTier[];
    },
  });
};

export const useActiveZonePricingTiers = () => {
  return useQuery({
    queryKey: ["zone-pricing-tiers", "active"],
    queryFn: async (): Promise<ZonePricingTier[]> => {
      const { data, error } = await supabase
        .from("zone_pricing_tiers")
        .select("*")
        .eq("is_active", true)
        .order("zone_number", { ascending: true });

      if (error) throw error;
      return (data || []) as ZonePricingTier[];
    },
  });
};

export const useUpdateZonePricingTier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...tier }: ZonePricingTierUpdate) => {
      const { data, error } = await supabase
        .from("zone_pricing_tiers")
        .update(tier)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["zone-pricing-tiers"] });
      toast.success("Zone tarief bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating zone tier:", error);
      toast.error("Fout bij bijwerken zone tarief");
    },
  });
};
