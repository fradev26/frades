import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentDriver } from "./useCurrentDriver";
import { toast } from "sonner";

interface RatingDistribution {
  star: number;
  count: number;
}

export interface DriverRatingProfile {
  fradesAverage: number;
  fradesCount: number;
  distribution: RatingDistribution[];
  uberRating: number | null;
  uberCount: number;
  combinedAverage: number;
  combinedTotal: number;
}

export const useDriverRatingProfile = () => {
  const { data: driver } = useCurrentDriver();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["driver-rating-profile", driver?.id],
    queryFn: async (): Promise<DriverRatingProfile> => {
      if (!driver?.id) throw new Error("No driver");

      const { data: ratings, error } = await supabase
        .from("ride_ratings")
        .select("rating")
        .eq("driver_id", driver.id);

      if (error) throw error;

      const distribution: RatingDistribution[] = [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: (ratings || []).filter((r) => r.rating === star).length,
      }));

      const fradesCount = ratings?.length || 0;
      const fradesSum = ratings?.reduce((sum, r) => sum + r.rating, 0) || 0;
      const fradesAverage = fradesCount > 0 ? fradesSum / fradesCount : 0;

      const uberRating = driver.uber_rating ?? null;
      const uberCount = driver.uber_total_ratings ?? 0;

      const combinedTotal = fradesCount + uberCount;
      const combinedAverage =
        combinedTotal > 0
          ? (fradesSum + (uberRating ?? 0) * uberCount) / combinedTotal
          : 0;

      return {
        fradesAverage,
        fradesCount,
        distribution,
        uberRating,
        uberCount,
        combinedAverage,
        combinedTotal,
      };
    },
    enabled: !!driver?.id,
  });

  const updateUberRating = useMutation({
    mutationFn: async (params: { rating: number; totalRatings: number }) => {
      if (!driver?.id) throw new Error("No driver");

      const { error } = await supabase
        .from("drivers")
        .update({
          uber_rating: params.rating,
          uber_total_ratings: params.totalRatings,
        } as Record<string, unknown>)
        .eq("id", driver.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-rating-profile"] });
      queryClient.invalidateQueries({ queryKey: ["current-driver"] });
    },
  });

  return { ...query, updateUberRating };
};
