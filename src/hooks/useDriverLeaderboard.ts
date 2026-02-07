import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, subMonths, startOfDay } from "date-fns";

export type SortBy = "revenue" | "rides" | "rating";
export type Period = "month" | "lastMonth" | "all";

export interface LeaderboardEntry {
  id: string;
  name: string;
  status: "online" | "offline" | "on_ride" | "break";
  rating: number;
  totalRides: number;
  totalRevenue: number;
}

export const useDriverLeaderboard = (sortBy: SortBy = "revenue", period: Period = "month") => {
  return useQuery({
    queryKey: ["driver-leaderboard", sortBy, period],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      // Calculate period start date
      let periodStart: Date | null = null;
      const now = new Date();
      
      if (period === "month") {
        periodStart = startOfMonth(now);
      } else if (period === "lastMonth") {
        periodStart = startOfMonth(subMonths(now, 1));
      }
      // "all" means no date filter

      // Fetch all drivers with their profiles
      const { data: drivers, error: driversError } = await supabase
        .from("drivers")
        .select(`
          id,
          status,
          rating,
          profile:profiles!drivers_profile_id_fkey (
            full_name
          )
        `);

      if (driversError) throw driversError;

      // Fetch completed rides with optional period filter
      let ridesQuery = supabase
        .from("rides")
        .select("driver_id, price, completed_at")
        .eq("status", "completed")
        .not("driver_id", "is", null);

      if (periodStart) {
        ridesQuery = ridesQuery.gte("completed_at", periodStart.toISOString());
        
        // For lastMonth, also add end date filter
        if (period === "lastMonth") {
          const periodEnd = startOfMonth(now);
          ridesQuery = ridesQuery.lt("completed_at", periodEnd.toISOString());
        }
      }

      const { data: rides, error: ridesError } = await ridesQuery;

      if (ridesError) throw ridesError;

      // Aggregate rides per driver
      const rideStats = new Map<string, { count: number; revenue: number }>();
      
      for (const ride of rides || []) {
        if (!ride.driver_id) continue;
        
        const existing = rideStats.get(ride.driver_id) || { count: 0, revenue: 0 };
        rideStats.set(ride.driver_id, {
          count: existing.count + 1,
          revenue: existing.revenue + (ride.price || 0),
        });
      }

      // Build leaderboard entries
      const entries: LeaderboardEntry[] = (drivers || []).map((driver) => {
        const stats = rideStats.get(driver.id) || { count: 0, revenue: 0 };
        const profile = driver.profile as { full_name: string | null } | null;
        
        return {
          id: driver.id,
          name: profile?.full_name || "Onbekend",
          status: driver.status as LeaderboardEntry["status"],
          rating: driver.rating || 0,
          totalRides: stats.count,
          totalRevenue: stats.revenue,
        };
      });

      // Sort based on sortBy parameter
      entries.sort((a, b) => {
        switch (sortBy) {
          case "revenue":
            return b.totalRevenue - a.totalRevenue;
          case "rides":
            return b.totalRides - a.totalRides;
          case "rating":
            return b.rating - a.rating;
          default:
            return b.totalRevenue - a.totalRevenue;
        }
      });

      // Return top 10
      return entries.slice(0, 10);
    },
  });
};
