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

// Single setting hook (existing)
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

// Multiple settings hook (NEW)
export const useSystemSettings = (keys: string[]) => {
  return useQuery({
    queryKey: ["system-settings", keys],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("system_settings")
        .select("*")
        .in("key", keys);

      if (error) throw error;
      
      // Convert array to key-value object
      return (data || []).reduce((acc, item) => {
        acc[item.key] = item.value;
        return acc;
      }, {} as Record<string, Json>);
    },
    enabled: keys.length > 0,
  });
};

// Single setting update (existing)
export const useUpdateSystemSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: Json }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Use upsert now that we have unique constraint
      const { data, error } = await supabase
        .from("system_settings")
        .upsert({
          key,
          value,
          updated_at: new Date().toISOString(),
          updated_by: user?.id || null,
        }, { onConflict: 'key' })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["system-setting", variables.key] });
      queryClient.invalidateQueries({ queryKey: ["system-settings"] });
    },
  });
};

// Bulk update hook (NEW)
export const useBulkUpdateSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Record<string, Json>) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const operations = Object.entries(settings).map(([key, value]) => ({
        key,
        value,
        updated_at: new Date().toISOString(),
        updated_by: user?.id || null,
      }));

      // Upsert all settings at once
      const { error } = await supabase
        .from("system_settings")
        .upsert(operations, { onConflict: 'key' });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-setting"] });
      queryClient.invalidateQueries({ queryKey: ["system-settings"] });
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
