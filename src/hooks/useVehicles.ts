import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "sonner";

export type Vehicle = Tables<"vehicles">;
export type VehicleInsert = TablesInsert<"vehicles">;
export type VehicleUpdate = TablesUpdate<"vehicles">;

export interface VehicleDriver {
  id: string;
  status: string;
  profile: {
    full_name: string | null;
    email: string;
  } | null;
}

export interface VehicleWithDriver extends Vehicle {
  drivers?: VehicleDriver[];
  driverCount?: number;
}

export const useVehicles = () => {
  return useQuery({
    queryKey: ["vehicles"],
    queryFn: async (): Promise<VehicleWithDriver[]> => {
      const { data, error } = await supabase
        .from("vehicles")
        .select(`
          *,
          drivers(
            id,
            status,
            profile:profiles(full_name, email)
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Transform the data to include driver count
      return (data || []).map(vehicle => ({
        ...vehicle,
        drivers: vehicle.drivers || [],
        driverCount: vehicle.drivers?.length || 0,
      }));
    },
  });
};

export const useVehicle = (id: string | null) => {
  return useQuery({
    queryKey: ["vehicle", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
};

export const useCreateVehicle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (vehicle: VehicleInsert) => {
      const { data, error } = await supabase
        .from("vehicles")
        .insert(vehicle)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Voertuig toegevoegd");
    },
    onError: (error) => {
      console.error("Error creating vehicle:", error);
      toast.error("Fout bij toevoegen voertuig");
    },
  });
};

export const useUpdateVehicle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...vehicle }: VehicleUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("vehicles")
        .update(vehicle)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Voertuig bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating vehicle:", error);
      toast.error("Fout bij bijwerken voertuig");
    },
  });
};

export const useDeleteVehicle = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("vehicles")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Voertuig verwijderd");
    },
    onError: (error) => {
      console.error("Error deleting vehicle:", error);
      toast.error("Fout bij verwijderen voertuig");
    },
  });
};
