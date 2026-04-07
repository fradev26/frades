import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, startOfWeek, subMonths } from "date-fns";

export type SortBy = "revenue" | "rides" | "rating";
export type Period = "week" | "month" | "lastMonth" | "all";

export interface LeaderboardEntry {
  id: string;
  name: string;
  status: "online" | "offline" | "on_ride" | "break";
  rating: number;
  totalRides: number;
  totalRevenue: number;
  fradesRevenue: number;
  uberRevenue: number;
  hoursWorked: number;
  revenuePerHour: number;
}

export const useDriverLeaderboard = (sortBy: SortBy = "revenue", period: Period = "month") => {
  return useQuery({
    queryKey: ["driver-leaderboard", sortBy, period],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      // Calculate period start date
      let periodStart: Date | null = null;
      const now = new Date();
      
      if (period === "week") {
        periodStart = startOfWeek(now, { weekStartsOn: 1 });
      } else if (period === "month") {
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

      // Fetch UBER receipts with optional period filter
      let receiptsQuery = supabase
        .from("driver_daily_receipts")
        .select("driver_id, amount, date, ride_count, hours_worked");

      if (periodStart) {
        ridesQuery = ridesQuery.gte("completed_at", periodStart.toISOString());
        receiptsQuery = receiptsQuery.gte("date", periodStart.toISOString().slice(0, 10));
        
        if (period === "lastMonth") {
          const periodEnd = startOfMonth(now);
          ridesQuery = ridesQuery.lt("completed_at", periodEnd.toISOString());
          receiptsQuery = receiptsQuery.lt("date", periodEnd.toISOString().slice(0, 10));
        }
      }

      const [ridesResult, receiptsResult] = await Promise.all([
        ridesQuery,
        receiptsQuery,
      ]);

      if (ridesResult.error) throw ridesResult.error;
      if (receiptsResult.error) throw receiptsResult.error;

      // Aggregate Frades rides per driver
      const rideStats = new Map<string, { count: number; revenue: number }>();
      for (const ride of ridesResult.data || []) {
        if (!ride.driver_id) continue;
        const existing = rideStats.get(ride.driver_id) || { count: 0, revenue: 0 };
        rideStats.set(ride.driver_id, {
          count: existing.count + 1,
          revenue: existing.revenue + (ride.price || 0),
        });
      }

      // Aggregate UBER receipts per driver
      const uberStats = new Map<string, { revenue: number; rides: number; hours: number }>();
      for (const receipt of receiptsResult.data || []) {
        const existing = uberStats.get(receipt.driver_id) || { revenue: 0, rides: 0, hours: 0 };
        uberStats.set(receipt.driver_id, {
          revenue: existing.revenue + Number(receipt.amount || 0),
          rides: existing.rides + (receipt.ride_count || 0),
          hours: existing.hours + Number(receipt.hours_worked || 0),
        });
      }

      // Build leaderboard entries
      const entries: LeaderboardEntry[] = (drivers || []).map((driver) => {
        const frades = rideStats.get(driver.id) || { count: 0, revenue: 0 };
        const uber = uberStats.get(driver.id) || { revenue: 0, rides: 0, hours: 0 };
        const profile = driver.profile as { full_name: string | null } | null;
        
        return {
          id: driver.id,
          name: profile?.full_name || "Onbekend",
          status: driver.status as LeaderboardEntry["status"],
          rating: driver.rating || 0,
          totalRides: frades.count + uber.rides,
          fradesRevenue: frades.revenue,
          uberRevenue: uber.revenue,
          totalRevenue: frades.revenue + uber.revenue,
          hoursWorked: uber.hours,
          revenuePerHour: uber.hours > 0 ? (frades.revenue + uber.revenue) / uber.hours : 0,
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

      return entries;
    },
  });
};
