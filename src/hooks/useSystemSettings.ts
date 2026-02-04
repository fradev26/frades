import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

interface SystemSetting {
  id: string;
  key: string;
  value: Json;
  updated_at: string;
  updated_by: string | null;
}

export const useSystemSetting = (key: string) => {
  return useQuery({
    queryKey: ["system-setting", key],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("system_settings")
        .select("*")
        .eq("key", key)
        .maybeSingle();

      if (error) throw error;
      return data as SystemSetting | null;
    },
  });
};

export const useUpdateSystemSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: Json }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // First try to update existing record
      const { data: existing } = await supabase
        .from("system_settings")
        .select("id")
        .eq("key", key)
        .maybeSingle();

      if (existing) {
        // Update existing
        const { data, error } = await supabase
          .from("system_settings")
          .update({
            value,
            updated_at: new Date().toISOString(),
            updated_by: user?.id || null,
          })
          .eq("key", key)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert new
        const { data, error } = await supabase
          .from("system_settings")
          .insert([{
            key,
            value,
            updated_at: new Date().toISOString(),
            updated_by: user?.id || null,
          }])
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["system-setting", variables.key] });
    },
  });
};

// Convenience hook specifically for demo mode
export const useDemoModeEnabled = () => {
  const { data, isLoading, error } = useSystemSetting("demo_mode_payments");
  
  return {
    isDemoMode: data?.value === true,
    isLoading,
    error,
  };
};
