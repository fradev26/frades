import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { subWeeks, getISOWeek, getISOWeekYear } from "date-fns";
import {
  getOperationalDayStart,
  getOperationalDayEnd,
  getOperationalWeekStart,
  getOperationalWeekEnd,
  getOperationalMonthStart,
  getOperationalMonthEnd,
  getOperationalDateString,
} from "@/lib/operationalTime";

export type EarningsPeriod = "today" | "week" | "month";

export interface EarningsData {
  totalEarnings: number;
  ridesCount: number;
  averagePerRide: number;
  fradesRevenue: number;
  uberRevenue: number;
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

const getPeriodDates = (period: EarningsPeriod) => {
  const now = new Date();
  switch (period) {
    case "today":
      return { start: getOperationalDayStart(now), end: getOperationalDayEnd(now) };
    case "week":
      return { start: getOperationalWeekStart(now), end: getOperationalWeekEnd(now) };
    case "month":
      return { start: getOperationalMonthStart(now), end: getOperationalMonthEnd(now) };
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

      if (!driver) {
        return { totalEarnings: 0, ridesCount: 0, averagePerRide: 0, fradesRevenue: 0, uberRevenue: 0, uberRides: 0, completedRides: [] };
      }

      const { start, end } = getPeriodDates(period);

      // Fetch Frades rides assigned to this driver
      const { data: fradesRides, error: fradesError } = await supabase
        .from("rides")
        .select("id, pickup_location, dropoff_location, price, completed_at, customer_name")
        .eq("driver_id", driver.id)
        .eq("status", "completed")
        .gte("completed_at", start.toISOString())
        .lte("completed_at", end.toISOString())
        .order("completed_at", { ascending: false });
      if (fradesError) throw fradesError;

      const platformRides = fradesRides || [];

      // Fetch Uber daily receipts for this driver in the period (operational date keys)
      let receiptsQuery = supabase
        .from("driver_daily_receipts")
        .select("amount, ride_count, hours_worked, date")
        .eq("driver_id", driver.id);

      if (period === "today") {
        receiptsQuery = receiptsQuery.eq("date", getOperationalDateString(new Date()));
      } else {
        receiptsQuery = receiptsQuery
          .gte("date", getOperationalDateString(start))
          .lte("date", getOperationalDateString(end));
      }

      const { data: receipts, error: receiptsError } = await receiptsQuery;

      if (receiptsError) throw receiptsError;

      const fradesRevenue = platformRides.reduce((sum, r) => sum + (r.price || 0), 0);
      const uberRevenue = (receipts || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);
      const uberRides = (receipts || []).reduce((sum, r) => sum + (r.ride_count || 0), 0);
      const totalRides = platformRides.length + uberRides;
      const totalEarnings = fradesRevenue + uberRevenue;

      return {
        totalEarnings,
        ridesCount: totalRides,
        averagePerRide: totalRides > 0 ? totalEarnings / totalRides : 0,
        fradesRevenue,
        uberRevenue,
        uberRides,
        completedRides: platformRides,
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
      const eightWeeksAgo = subWeeks(now, 8);

      // Fetch Frades rides assigned to this driver (last 8 weeks)
      const { data: fradesRides, error: fradesError } = await supabase
        .from("rides")
        .select("id, price, completed_at")
        .eq("driver_id", driver.id)
        .eq("status", "completed")
        .gte("completed_at", eightWeeksAgo.toISOString());
      if (fradesError) throw fradesError;

      const platformRides = fradesRides || [];

      // Fetch Uber receipts (last 8 weeks)
      const { data: receipts, error: receiptsError } = await supabase
        .from("driver_daily_receipts")
        .select("amount, ride_count, date")
        .eq("driver_id", driver.id)
        .gte("date", eightWeeksAgo.toISOString().slice(0, 10));
      if (receiptsError) throw receiptsError;

      // Group by ISO week
      const weekBuckets = new Map<string, { revenue: number; rides: number }>();

      for (const ride of platformRides) {
        if (!ride.completed_at) continue;
        const d = new Date(ride.completed_at);
        const key = `${getISOWeekYear(d)}-W${getISOWeek(d)}`;
        const existing = weekBuckets.get(key) || { revenue: 0, rides: 0 };
        weekBuckets.set(key, { revenue: existing.revenue + (ride.price || 0), rides: existing.rides + 1 });
      }

      for (const receipt of receipts || []) {
        const d = new Date(receipt.date + "T12:00:00");
        const key = `${getISOWeekYear(d)}-W${getISOWeek(d)}`;
        const existing = weekBuckets.get(key) || { revenue: 0, rides: 0 };
        weekBuckets.set(key, { revenue: existing.revenue + Number(receipt.amount || 0), rides: existing.rides + (receipt.ride_count || 0) });
      }

      const currentWeekKey = `${getISOWeekYear(now)}-W${getISOWeek(now)}`;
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
