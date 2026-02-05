import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfDay, startOfWeek, startOfMonth, endOfDay, endOfWeek, endOfMonth } from "date-fns";

export type EarningsPeriod = "today" | "week" | "month";

export interface EarningsData {
  totalEarnings: number;
  ridesCount: number;
  averagePerRide: number;
  completedRides: {
    id: string;
    pickup_location: string;
    dropoff_location: string;
    price: number;
    completed_at: string;
    customer_name: string | null;
  }[];
}

const getPeriodDates = (period: EarningsPeriod) => {
  const now = new Date();
  
  switch (period) {
    case "today":
      return {
        start: startOfDay(now),
        end: endOfDay(now),
      };
    case "week":
      return {
        start: startOfWeek(now, { weekStartsOn: 1 }),
        end: endOfWeek(now, { weekStartsOn: 1 }),
      };
    case "month":
      return {
        start: startOfMonth(now),
        end: endOfMonth(now),
      };
  }
};

export const useDriverEarnings = (period: EarningsPeriod = "today") => {
  return useQuery({
    queryKey: ["driver-earnings", period],
    queryFn: async (): Promise<EarningsData> => {
      // Get current driver
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: driver } = await supabase
        .from("drivers")
        .select("id, vehicle_id")
        .eq("profile_id", user.id)
        .single();

      if (!driver?.vehicle_id) {
        return {
          totalEarnings: 0,
          ridesCount: 0,
          averagePerRide: 0,
          completedRides: [],
        };
      }

      const { start, end } = getPeriodDates(period);

      // Fetch completed rides for the period
      const { data: rides, error } = await supabase
        .from("rides")
        .select("id, pickup_location, dropoff_location, price, completed_at, customer_name")
        .eq("vehicle_id", driver.vehicle_id)
        .eq("status", "completed")
        .gte("completed_at", start.toISOString())
        .lte("completed_at", end.toISOString())
        .order("completed_at", { ascending: false });

      if (error) throw error;

      const completedRides = rides || [];
      const totalEarnings = completedRides.reduce((sum, ride) => sum + (ride.price || 0), 0);
      const ridesCount = completedRides.length;
      const averagePerRide = ridesCount > 0 ? totalEarnings / ridesCount : 0;

      return {
        totalEarnings,
        ridesCount,
        averagePerRide,
        completedRides,
      };
    },
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // 1 minute
  });
};
