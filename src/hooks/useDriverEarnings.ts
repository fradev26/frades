import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { subWeeks, getISOWeek, getISOWeekYear } from "date-fns";
import { exclVat } from "@/lib/profitability";
import { revenueRange, formatLocalISOString, driverRevenue, externalInRange } from "@/lib/driverRevenue";
import { fetchAllPages } from "@/lib/fetchAllPages";
import type { BalanceData } from "@/lib/driverBalance";
import {
  getOperationalDayStart,
  getOperationalWeekStart,
  getOperationalDateString,
} from "@/lib/operationalTime";

export type EarningsPeriod = "today" | "week" | "month";

export interface EarningsData {
  totalEarnings: number;
  ridesCount: number;
  averagePerRide: number;
  fradesRevenue: number;
  uberRevenue: number;
  externalRevenue: number;
  uberRides: number;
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

      if (!driver) {
        return { totalEarnings: 0, ridesCount: 0, averagePerRide: 0, fradesRevenue: 0, uberRevenue: 0, externalRevenue: 0, uberRides: 0, completedRides: [] };
      }

      const range = revenueRange(period);
      const [platformRides, receipts, balanceResult] = await Promise.all([
        fetchAllPages((from, to) => supabase.from("rides")
          .select("id, driver_id, pickup_time, pickup_location, dropoff_location, price, completed_at, customer_name")
          .eq("driver_id", driver.id).eq("status", "completed")
          .gte("pickup_time", formatLocalISOString(range.start ?? range.end)).lte("pickup_time", formatLocalISOString(range.end))
          .order("id").range(from, to)),
        fetchAllPages((from, to) => supabase.from("driver_daily_receipts").select("id, driver_id, amount, ride_count, hours_worked, date")
          .eq("driver_id", driver.id).gte("date", range.receiptStart ?? range.receiptEnd).lte("date", range.receiptEnd).order("id").range(from, to)),
        supabase.rpc("get_my_balance"),
      ]);
      if (balanceResult.error) throw balanceResult.error;
      const own = balanceResult.data as unknown as BalanceData;
      const external = (own.months ?? []).map((m) => ({ driver_id: driver.id, startKey: m.month.slice(0, 7), endKey: m.month.slice(0, 7), amount: Number(m.external) }));
      const totals = driverRevenue(driver.id, platformRides, receipts, external, range);
      const { fradesRevenue, uberRevenue, externalRevenue, uberRides, totalRides } = totals;
      const totalEarnings = totals.totalRevenue;

      return {
        totalEarnings,
        ridesCount: totalRides,
        averagePerRide: totalRides > 0 ? totalEarnings / totalRides : 0,
        fradesRevenue,
        uberRevenue,
        externalRevenue,
        uberRides,
        completedRides: platformRides.map((r) => ({ ...r, price: exclVat(r.price || 0), completed_at: r.completed_at || r.pickup_time })),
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

      if (!driver) {
        return { avgWeeklyRevenue: 0, avgWeeklyRides: 0, currentWeekRevenue: 0, currentWeekRides: 0, comparisonPercent: 0, isAboveAverage: false };
      }

      const now = new Date();
      const eightWeeksAgo = getOperationalWeekStart(subWeeks(now, 8));
      const [platformRides, receipts, ownResult] = await Promise.all([
        fetchAllPages((from, to) => supabase.from("rides").select("id, driver_id, price, pickup_time").eq("driver_id", driver.id).eq("status", "completed")
          .gte("pickup_time", formatLocalISOString(eightWeeksAgo)).lte("pickup_time", formatLocalISOString(revenueRange("week", now).end)).order("id").range(from, to)),
        fetchAllPages((from, to) => supabase.from("driver_daily_receipts").select("id, driver_id, amount, ride_count, date").eq("driver_id", driver.id)
          .gte("date", getOperationalDateString(eightWeeksAgo)).lte("date", revenueRange("week", now).receiptEnd).order("id").range(from, to)),
        supabase.rpc("get_my_balance"),
      ]);
      if (ownResult.error) throw ownResult.error;
      const own = ownResult.data as unknown as BalanceData;
      const external = (own.months ?? []).map((m) => ({ driver_id: driver.id, startKey: m.month.slice(0, 7), endKey: m.month.slice(0, 7), amount: Number(m.external) }));

      // Group by ISO week
      const weekBuckets = new Map<string, { revenue: number; rides: number }>();

      for (const ride of platformRides) {
        if (!ride.pickup_time) continue;
        const d = getOperationalDayStart(new Date(ride.pickup_time));
        const key = `${getISOWeekYear(d)}-W${getISOWeek(d)}`;
        const existing = weekBuckets.get(key) || { revenue: 0, rides: 0 };
        weekBuckets.set(key, { revenue: existing.revenue + exclVat(ride.price || 0), rides: existing.rides + 1 });
      }

      for (const receipt of receipts || []) {
        const d = new Date(receipt.date + "T12:00:00");
        const key = `${getISOWeekYear(d)}-W${getISOWeek(d)}`;
        const existing = weekBuckets.get(key) || { revenue: 0, rides: 0 };
        weekBuckets.set(key, { revenue: existing.revenue + exclVat(Number(receipt.amount || 0)), rides: existing.rides + (receipt.ride_count || 0) });
      }

      for (let i = 0; i <= 8; i++) {
        const week = revenueRange("week", subWeeks(now, i));
        const anchor = week.start ?? now;
        const key = `${getISOWeekYear(anchor)}-W${getISOWeek(anchor)}`;
        const value = weekBuckets.get(key);
        const extra = externalInRange(external, week);
        if (value || extra !== 0) weekBuckets.set(key, { revenue: (value?.revenue ?? 0) + extra, rides: value?.rides ?? 0 });
      }

      const currentWeekKey = `${getISOWeekYear(getOperationalWeekStart(now))}-W${getISOWeek(getOperationalWeekStart(now))}`;
      const currentWeek = weekBuckets.get(currentWeekKey) || { revenue: 0, rides: 0 };

      let totalRevenue = 0, totalRides = 0, weekCount = 0;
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
