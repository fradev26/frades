import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfDay, startOfWeek, startOfMonth, endOfDay, endOfWeek, endOfMonth, subWeeks, subDays, subMonths, getISOWeek, getISOWeekYear } from "date-fns";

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

export interface WeekComparisonData {
  avgWeeklyRevenue: number;
  avgWeeklyRides: number;
  currentWeekRevenue: number;
  currentWeekRides: number;
  comparisonPercent: number;
  isAboveAverage: boolean;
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
    staleTime: 30000,
    refetchInterval: 60000,
  });
};

export const useWeekComparison = () => {
  return useQuery({
    queryKey: ["driver-week-comparison"],
    queryFn: async (): Promise<WeekComparisonData> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: driver } = await supabase
        .from("drivers")
        .select("id, vehicle_id")
        .eq("profile_id", user.id)
        .single();

      if (!driver?.vehicle_id) {
        return { avgWeeklyRevenue: 0, avgWeeklyRides: 0, currentWeekRevenue: 0, currentWeekRides: 0, comparisonPercent: 0, isAboveAverage: false };
      }

      const now = new Date();
      const eightWeeksAgo = subWeeks(now, 8);
      const currentWeekStart = startOfWeek(now, { weekStartsOn: 1 });

      const { data: rides, error } = await supabase
        .from("rides")
        .select("price, completed_at")
        .eq("vehicle_id", driver.vehicle_id)
        .eq("status", "completed")
        .gte("completed_at", eightWeeksAgo.toISOString())
        .order("completed_at", { ascending: false });

      if (error) throw error;

      // Group by ISO week
      const weekBuckets = new Map<string, { revenue: number; rides: number }>();
      for (const ride of rides || []) {
        if (!ride.completed_at) continue;
        const d = new Date(ride.completed_at);
        const key = `${getISOWeekYear(d)}-W${getISOWeek(d)}`;
        const existing = weekBuckets.get(key) || { revenue: 0, rides: 0 };
        weekBuckets.set(key, {
          revenue: existing.revenue + (ride.price || 0),
          rides: existing.rides + 1,
        });
      }

      const currentWeekKey = `${getISOWeekYear(now)}-W${getISOWeek(now)}`;
      const currentWeek = weekBuckets.get(currentWeekKey) || { revenue: 0, rides: 0 };

      // Calculate average from previous weeks (exclude current)
      let totalRevenue = 0;
      let totalRides = 0;
      let weekCount = 0;
      for (const [key, data] of weekBuckets) {
        if (key !== currentWeekKey) {
          totalRevenue += data.revenue;
          totalRides += data.rides;
          weekCount++;
        }
      }

      const avgWeeklyRevenue = weekCount > 0 ? totalRevenue / weekCount : 0;
      const avgWeeklyRides = weekCount > 0 ? totalRides / weekCount : 0;
      const comparisonPercent = avgWeeklyRevenue > 0
        ? ((currentWeek.revenue - avgWeeklyRevenue) / avgWeeklyRevenue) * 100
        : 0;

      return {
        avgWeeklyRevenue,
        avgWeeklyRides: Math.round(avgWeeklyRides * 10) / 10,
        currentWeekRevenue: currentWeek.revenue,
        currentWeekRides: currentWeek.rides,
        comparisonPercent: Math.round(comparisonPercent * 10) / 10,
        isAboveAverage: currentWeek.revenue >= avgWeeklyRevenue,
      };
    },
    staleTime: 60000,
  });
};
