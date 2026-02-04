import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface RideRating {
  id: string;
  ride_id: string;
  customer_id: string;
  driver_id: string | null;
  rating: number;
  feedback: string | null;
  created_at: string;
}

// Get rating for a specific ride
export const useRideRating = (rideId: string | undefined) => {
  return useQuery({
    queryKey: ["ride-rating", rideId],
    queryFn: async () => {
      if (!rideId) return null;
      
      const { data, error } = await supabase
        .from("ride_ratings")
        .select("*")
        .eq("ride_id", rideId)
        .maybeSingle();

      if (error) throw error;
      return data as RideRating | null;
    },
    enabled: !!rideId,
  });
};

// Get all ratings for the current customer
export const useCustomerRatings = () => {
  return useQuery({
    queryKey: ["customer-ratings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ride_ratings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as RideRating[];
    },
  });
};

// Get ratings map for multiple rides (for Activity page)
export const useRidesRatingsMap = (rideIds: string[]) => {
  return useQuery({
    queryKey: ["rides-ratings-map", rideIds],
    queryFn: async () => {
      if (rideIds.length === 0) return {};

      const { data, error } = await supabase
        .from("ride_ratings")
        .select("ride_id, rating")
        .in("ride_id", rideIds);

      if (error) throw error;

      // Create a map of ride_id -> rating
      const ratingsMap: Record<string, number> = {};
      data?.forEach((r) => {
        ratingsMap[r.ride_id] = r.rating;
      });
      return ratingsMap;
    },
    enabled: rideIds.length > 0,
  });
};

// Submit a new rating
export const useSubmitRating = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      rideId,
      rating,
      feedback,
      driverId,
    }: {
      rideId: string;
      rating: number;
      feedback?: string;
      driverId?: string | null;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Niet ingelogd");

      const { data, error } = await supabase
        .from("ride_ratings")
        .insert({
          ride_id: rideId,
          customer_id: userData.user.id,
          driver_id: driverId || null,
          rating,
          feedback: feedback || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-ratings"] });
      queryClient.invalidateQueries({ queryKey: ["rides-ratings-map"] });
      queryClient.invalidateQueries({ queryKey: ["ride-rating"] });
      queryClient.invalidateQueries({ queryKey: ["average-rating"] });
    },
    onError: (error) => {
      console.error("Error submitting rating:", error);
      toast({
        title: "Fout bij versturen",
        description: "Kon de beoordeling niet opslaan. Probeer het opnieuw.",
        variant: "destructive",
      });
    },
  });
};

// Get average rating (for homepage trust badge)
export const useAverageRating = () => {
  return useQuery({
    queryKey: ["average-rating"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ride_ratings")
        .select("rating");

      if (error) throw error;

      if (!data || data.length === 0) {
        return { average: 4.9, count: 0 }; // Default fallback
      }

      const sum = data.reduce((acc, r) => acc + r.rating, 0);
      const average = sum / data.length;
      
      return {
        average: Math.round(average * 10) / 10,
        count: data.length,
      };
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });
};
