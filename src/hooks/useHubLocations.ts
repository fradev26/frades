import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface HubLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface HubLocationInsert {
  name: string;
  lat: number;
  lng: number;
  is_active?: boolean;
}

export interface HubLocationUpdate {
  id: string;
  name?: string;
  lat?: number;
  lng?: number;
  is_active?: boolean;
}

export const useHubLocations = () => {
  return useQuery({
    queryKey: ["hub-locations"],
    queryFn: async (): Promise<HubLocation[]> => {
      const { data, error } = await supabase
        .from("hub_locations")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      return (data || []) as HubLocation[];
    },
  });
};

export const useActiveHubLocations = () => {
  return useQuery({
    queryKey: ["hub-locations", "active"],
    queryFn: async (): Promise<HubLocation[]> => {
      const { data, error } = await supabase
        .from("hub_locations")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) throw error;
      return (data || []) as HubLocation[];
    },
  });
};

export const useCreateHubLocation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (hub: HubLocationInsert) => {
      const { data, error } = await supabase
        .from("hub_locations")
        .insert(hub)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hub-locations"] });
      toast.success("Hub aangemaakt");
    },
    onError: (error) => {
      console.error("Error creating hub:", error);
      toast.error("Fout bij aanmaken hub");
    },
  });
};

export const useUpdateHubLocation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...hub }: HubLocationUpdate) => {
      const { data, error } = await supabase
        .from("hub_locations")
        .update(hub)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hub-locations"] });
      toast.success("Hub bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating hub:", error);
      toast.error("Fout bij bijwerken hub");
    },
  });
};

export const useDeleteHubLocation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("hub_locations")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hub-locations"] });
      toast.success("Hub verwijderd");
    },
    onError: (error) => {
      console.error("Error deleting hub:", error);
      toast.error("Fout bij verwijderen hub");
    },
  });
};
