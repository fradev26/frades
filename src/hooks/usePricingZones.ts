import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface PricingZone {
  id: string;
  pricing_config_id: string;
  name: string;
  coordinates: unknown;
  center_lat: number | null;
  center_lng: number | null;
  radius_km: number | null;
  demand_score: number | null;
  supply_score: number | null;
  multiplier: number | null;
  new_ride_probability: number | null;
  is_active: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface PricingZoneInsert {
  pricing_config_id: string;
  name: string;
  center_lat?: number;
  center_lng?: number;
  radius_km?: number;
  demand_score?: number;
  supply_score?: number;
  multiplier?: number;
  new_ride_probability?: number;
  is_active?: boolean;
}

export interface PricingZoneUpdate {
  id: string;
  name?: string;
  center_lat?: number;
  center_lng?: number;
  radius_km?: number;
  demand_score?: number;
  supply_score?: number;
  multiplier?: number;
  new_ride_probability?: number;
  is_active?: boolean;
}

export const usePricingZones = (pricingConfigId?: string) => {
  return useQuery({
    queryKey: ["pricing-zones", pricingConfigId],
    queryFn: async (): Promise<PricingZone[]> => {
      if (!pricingConfigId) return [];
      
      const { data, error } = await supabase
        .from("pricing_zones")
        .select("*")
        .eq("pricing_config_id", pricingConfigId)
        .order("name", { ascending: true });

      if (error) throw error;
      return (data || []) as PricingZone[];
    },
    enabled: !!pricingConfigId,
  });
};

export const useCreatePricingZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (zone: PricingZoneInsert) => {
      const { data, error } = await supabase
        .from("pricing_zones")
        .insert(zone)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["pricing-zones", variables.pricing_config_id] });
      toast.success("Zone aangemaakt");
    },
    onError: (error) => {
      console.error("Error creating zone:", error);
      toast.error("Fout bij aanmaken zone");
    },
  });
};

export const useUpdatePricingZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...zone }: PricingZoneUpdate) => {
      const { data, error } = await supabase
        .from("pricing_zones")
        .update(zone)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pricing-zones"] });
      toast.success("Zone bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating zone:", error);
      toast.error("Fout bij bijwerken zone");
    },
  });
};

export const useDeletePricingZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("pricing_zones")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pricing-zones"] });
      toast.success("Zone verwijderd");
    },
    onError: (error) => {
      console.error("Error deleting zone:", error);
      toast.error("Fout bij verwijderen zone");
    },
  });
};
