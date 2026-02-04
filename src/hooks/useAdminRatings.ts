import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface RatingWithDetails {
  id: string;
  rating: number;
  feedback: string | null;
  created_at: string;
  ride_id: string;
  customer_id: string;
  driver_id: string | null;
  customer: {
    full_name: string | null;
    email: string;
  } | null;
  ride: {
    pickup_location: string;
    dropoff_location: string;
    pickup_time: string;
  } | null;
  driver: {
    id: string;
    profile: {
      full_name: string | null;
    } | null;
  } | null;
}

export interface RatingFilters {
  rating?: number | null;
  driverId?: string | null;
  period?: "all" | "week" | "month" | "year";
}

export interface RatingStats {
  average: number;
  total: number;
  fiveStars: number;
  belowFour: number;
  distribution: Record<number, number>;
}

// Fetch all ratings with customer and ride details
export const useAdminRatings = (filters?: RatingFilters) => {
  return useQuery({
    queryKey: ["admin-ratings", filters],
    queryFn: async () => {
      let query = supabase
        .from("ride_ratings")
        .select(`
          *,
          customer:profiles!ride_ratings_customer_id_fkey(full_name, email),
          ride:rides!ride_ratings_ride_id_fkey(pickup_location, dropoff_location, pickup_time),
          driver:drivers!ride_ratings_driver_id_fkey(id, profile:profiles!drivers_profile_id_fkey(full_name))
        `)
        .order("created_at", { ascending: false });

      // Apply rating filter
      if (filters?.rating) {
        query = query.eq("rating", filters.rating);
      }

      // Apply driver filter
      if (filters?.driverId) {
        query = query.eq("driver_id", filters.driverId);
      }

      // Apply period filter
      if (filters?.period && filters.period !== "all") {
        const now = new Date();
        let startDate: Date;

        switch (filters.period) {
          case "week":
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case "month":
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          case "year":
            startDate = new Date(now.getFullYear(), 0, 1);
            break;
          default:
            startDate = new Date(0);
        }

        query = query.gte("created_at", startDate.toISOString());
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as unknown as RatingWithDetails[];
    },
  });
};

// Calculate rating statistics
export const useRatingStats = () => {
  return useQuery({
    queryKey: ["admin-rating-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ride_ratings")
        .select("rating");

      if (error) throw error;

      if (!data || data.length === 0) {
        return {
          average: 0,
          total: 0,
          fiveStars: 0,
          belowFour: 0,
          distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        } as RatingStats;
      }

      const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      let sum = 0;

      data.forEach((r) => {
        sum += r.rating;
        distribution[r.rating] = (distribution[r.rating] || 0) + 1;
      });

      return {
        average: Math.round((sum / data.length) * 10) / 10,
        total: data.length,
        fiveStars: distribution[5] || 0,
        belowFour: (distribution[1] || 0) + (distribution[2] || 0) + (distribution[3] || 0),
        distribution,
      } as RatingStats;
    },
  });
};

// Delete a rating (admin only)
export const useDeleteRating = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (ratingId: string) => {
      const { error } = await supabase
        .from("ride_ratings")
        .delete()
        .eq("id", ratingId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-ratings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-rating-stats"] });
      queryClient.invalidateQueries({ queryKey: ["average-rating"] });
      toast({
        title: "Beoordeling verwijderd",
        description: "De beoordeling is succesvol verwijderd.",
      });
    },
    onError: (error) => {
      console.error("Error deleting rating:", error);
      toast({
        title: "Fout bij verwijderen",
        description: "Kon de beoordeling niet verwijderen. Probeer het opnieuw.",
        variant: "destructive",
      });
    },
  });
};

// Fetch unique drivers for filter dropdown
export const useRatingDrivers = () => {
  return useQuery({
    queryKey: ["rating-drivers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("drivers")
        .select("id, profile:profiles!drivers_profile_id_fkey(full_name)")
        .order("profile(full_name)");

      if (error) throw error;
      return data;
    },
  });
};
