import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "sonner";

export type PricingConfig = Tables<"pricing_config">;
export type PricingConfigUpdate = TablesUpdate<"pricing_config">;

export const usePricingConfig = () => {
  return useQuery({
    queryKey: ["pricing-config"],
    queryFn: async (): Promise<PricingConfig | null> => {
      const { data, error } = await supabase
        .from("pricing_config")
        .select("*")
        .eq("is_active", true)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      return data;
    },
  });
};

export const useAllPricingConfigs = () => {
  return useQuery({
    queryKey: ["pricing-configs-all"],
    queryFn: async (): Promise<PricingConfig[]> => {
      const { data, error } = await supabase
        .from("pricing_config")
        .select("*")
        .order("is_active", { ascending: false })
        .order("name", { ascending: true });

      if (error) throw error;
      return data || [];
    },
  });
};

export const useUpdatePricingConfig = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...config }: PricingConfigUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("pricing_config")
        .update(config)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pricing-config"] });
      queryClient.invalidateQueries({ queryKey: ["pricing-configs-all"] });
      toast.success("Prijzen bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating pricing:", error);
      toast.error("Fout bij bijwerken prijzen");
    },
  });
};
