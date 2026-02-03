import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "sonner";

export type Driver = Tables<"drivers">;
export type DriverUpdate = TablesUpdate<"drivers">;

export interface DriverWithDetails extends Driver {
  profile: {
    id: string;
    full_name: string | null;
    email: string;
    phone: string | null;
  } | null;
  vehicle: {
    id: string;
    license_plate: string;
    model: string;
    brand: string | null;
  } | null;
}

export const useDrivers = () => {
  return useQuery({
    queryKey: ["drivers"],
    queryFn: async (): Promise<DriverWithDetails[]> => {
      const { data, error } = await supabase
        .from("drivers")
        .select(`
          *,
          profile:profiles!drivers_profile_id_fkey(id, full_name, email, phone),
          vehicle:vehicles(id, license_plate, model, brand)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });
};

export const useDriver = (id: string | null) => {
  return useQuery({
    queryKey: ["driver", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("drivers")
        .select(`
          *,
          profile:profiles!drivers_profile_id_fkey(id, full_name, email, phone),
          vehicle:vehicles(id, license_plate, model, brand)
        `)
        .eq("id", id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
};

export const useUpdateDriver = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...driver }: DriverUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("drivers")
        .update(driver)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drivers"] });
      toast.success("Chauffeur bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating driver:", error);
      toast.error("Fout bij bijwerken chauffeur");
    },
  });
};

export const useDeleteDriver = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("drivers")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drivers"] });
      toast.success("Chauffeur verwijderd");
    },
    onError: (error) => {
      console.error("Error deleting driver:", error);
      toast.error("Fout bij verwijderen chauffeur");
    },
  });
};

export const useInviteDriver = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      email: string;
      fullName: string;
      phone?: string;
      licenseNumber?: string;
      vehicleId?: string;
      password: string;
    }) => {
      const { data: result, error } = await supabase.functions.invoke("invite-driver", {
        body: data,
      });

      if (error) throw error;
      if (result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drivers"] });
      toast.success("Chauffeur toegevoegd");
    },
    onError: (error) => {
      console.error("Error creating driver:", error);
      toast.error("Fout bij toevoegen chauffeur: " + error.message);
    },
  });
};
