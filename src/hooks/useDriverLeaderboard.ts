import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { fetchAllPages } from "@/lib/fetchAllPages";
import { driverRevenue, revenueRange, formatLocalISOString, leaderboardDriverIds } from "@/lib/driverRevenue";
import { apexByDriver } from "@/lib/companyOverview";
import type { ProfExternal, ProfSplit } from "@/lib/profitability";
import type { BalanceData } from "@/lib/driverBalance";

export type SortBy = "revenue" | "rides" | "rating";
export type Period = "today" | "week" | "month" | "lastMonth" | "all" | "custom";

export interface LeaderboardEntry {
  id: string;
  name: string;
  status: "online" | "offline" | "on_ride" | "break";
  rating: number;
  totalRides: number;
  totalRevenue: number;
  fradesRevenue: number;
  uberRevenue: number;
  externalRevenue: number;
  hoursWorked: number;
  revenuePerHour: number;
}

export const useDriverLeaderboard = (
  sortBy: SortBy = "revenue",
  period: Period = "month",
  customStart?: Date,
  customEnd?: Date,
) => {
  const { isAdmin, user } = useAuth();
  return useQuery({
    queryKey: ["driver-leaderboard", "excl-vat", user?.id, isAdmin, sortBy, period, customStart?.getTime(), customEnd?.getTime()],
    enabled: !!user,
    refetchInterval: 5 * 60_000,
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const range = revenueRange(period, new Date(), customStart, customEnd);
      const { data: drivers, error: driversError } = await supabase.from("drivers").select("id, status, rating, profile:profiles!drivers_profile_id_fkey(full_name)");
      if (driversError) throw driversError;
      const [rides, receipts, external, splits] = await Promise.all([
        fetchAllPages((from, to) => {
          let q = supabase.from("rides").select("id, driver_id, price, pickup_time").eq("status", "completed").lte("pickup_time", formatLocalISOString(range.end));
          if (range.start) q = q.gte("pickup_time", formatLocalISOString(range.start));
          return q.order("id").range(from, to);
        }),
        fetchAllPages((from, to) => {
          let q = supabase.from("driver_daily_receipts").select("id, driver_id, amount, date, ride_count, hours_worked").lte("date", range.receiptEnd);
          if (range.receiptStart) q = q.gte("date", range.receiptStart);
          return q.order("id").range(from, to);
        }),
        (async (): Promise<ProfExternal[]> => {
          if (isAdmin) {
            const rows = await fetchAllPages((from, to) => supabase.from("monthly_external_revenue").select("id, driver_id, start_month, end_month, amount").lte("start_month", range.receiptEnd).order("id").range(from, to));
            const { data: apex, error } = await supabase.from("apex_revenue").select("driver_id, month, brand, amount").not("driver_id", "is", null).lte("month", range.receiptEnd);
            if (error) throw error;
            return [
              ...rows.map((e) => ({ driver_id: e.driver_id, startKey: e.start_month.slice(0, 7), endKey: e.end_month.slice(0, 7), amount: Number(e.amount) })),
              ...apexByDriver((apex ?? []).map((a) => ({ monthKey: a.month.slice(0, 7), brand: a.brand, amount: Number(a.amount), driver_id: a.driver_id }))),
            ];
          }
          const { data, error } = await supabase.rpc("get_my_balance");
          if (error) throw error;
          const own = data as unknown as BalanceData;
          return (own.months ?? []).map((m) => ({ driver_id: own.driver_id, startKey: m.month.slice(0, 7), endKey: m.month.slice(0, 7), amount: Number(m.external) }));
        })(),
        (async (): Promise<ProfSplit[]> => {
          if (!isAdmin) return [];
          const { data, error } = await supabase.from("cost_split_periods").select("start_month, end_month, driver_ids");
          if (error) throw error;
          return (data ?? []).map((p) => ({ startKey: p.start_month.slice(0, 7), endKey: p.end_month ? p.end_month.slice(0, 7) : null, driverIds: p.driver_ids ?? [] }));
        })(),
      ]);
      const visible = new Set(leaderboardDriverIds((drivers ?? []).map((d) => d.id), range, splits, rides, receipts));
      const entries: LeaderboardEntry[] = (drivers ?? []).filter((d) => visible.has(d.id)).map((driver) => ({
        id: driver.id,
        name: (driver.profile as { full_name: string | null } | null)?.full_name || "Onbekend",
        status: driver.status as LeaderboardEntry["status"],
        rating: driver.rating || 0,
        ...driverRevenue(driver.id, rides, receipts, external, range),
      }));
      return entries.sort((a, b) => sortBy === "rides" ? b.totalRides - a.totalRides : sortBy === "rating" ? b.rating - a.rating : b.totalRevenue - a.totalRevenue);
    },
  });
};
