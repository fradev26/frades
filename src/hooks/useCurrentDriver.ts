import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface CurrentDriverData {
  id: string;
  status: "online" | "offline" | "on_ride" | "break";
  rating: number | null;
  total_rides: number | null;
  license_number: string | null;
  uber_rating: number | null;
  uber_total_ratings: number | null;
  vehicle_id: string | null;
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
    color: string | null;
    seats: number;
    status: string;
  } | null;
}

export const useCurrentDriver = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["current-driver", user?.id],
    queryFn: async (): Promise<CurrentDriverData | null> => {
      if (!user?.id) return null;

      const { data, error } = await supabase
        .from("drivers")
        .select(`
          id,
          status,
          rating,
          total_rides,
          license_number,
          uber_rating,
          uber_total_ratings,
          vehicle_id,
          profile:profiles!drivers_profile_id_fkey(
            id,
            full_name,
            email,
            phone
          ),
          vehicle:vehicles!drivers_vehicle_id_fkey(
            id,
            license_plate,
            model,
            brand,
            color,
            seats,
            status
          )
        `)
        .eq("profile_id", user.id)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // No driver record found for this user
          return null;
        }
        throw error;
      }

      return data as unknown as CurrentDriverData;
    },
    enabled: !!user?.id,
  });
};

export const useUpdateDriverStatus = () => {
  const { user } = useAuth();

  const updateStatus = async (status: "online" | "offline" | "on_ride" | "break") => {
    if (!user?.id) throw new Error("Not authenticated");

    const { error } = await supabase
      .from("drivers")
      .update({ status })
      .eq("profile_id", user.id);

    if (error) throw error;
  };

  return { updateStatus };
};
