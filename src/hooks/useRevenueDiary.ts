import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, endOfMonth, eachDayOfInterval, format } from "date-fns";

export interface DailyRevenue {
  date: string;
  totalRevenue: number;
  fradesRevenue: number;
  uberRevenue: number;
  rideCount: number;
  averagePrice: number;
  driverBreakdown: Record<string, { revenue: number; count: number; driverName?: string }>;
  paymentMethodBreakdown: Record<string, { revenue: number; count: number }>;
}

export interface RevenueDiarySummary {
  totalRevenue: number;
  fradesRevenue: number;
  uberRevenue: number;
  totalRides: number;
  averagePerDay: number;
  bestDay: { date: string; revenue: number } | null;
  driverTotals: Record<string, { revenue: number; count: number; driverName: string }>;
}

export const useRevenueDiary = (startDate: Date, endDate: Date) => {
  return useQuery({
    queryKey: ["revenue-diary", startDate.toISOString(), endDate.toISOString()],
    queryFn: async (): Promise<{ daily: DailyRevenue[]; summary: RevenueDiarySummary }> => {
      // Get completed rides in the date range (grouped by pickup_time)
      const { data: rides, error: ridesError } = await supabase
        .from("rides")
        .select(`
          id,
          pickup_time,
          completed_at,
          price,
          payment_method,
          driver_id,
          driver:drivers!rides_driver_id_fkey(
            id,
            profile:profiles(full_name)
          )
        `)
        .eq("status", "completed")
        .gte("pickup_time", startDate.toISOString())
        .lte("pickup_time", endDate.toISOString())
        .order("pickup_time", { ascending: true });

      if (ridesError) throw ridesError;

      // Fetch UBER receipts in the date range
      const startStr = format(startDate, "yyyy-MM-dd");
      const endStr = format(endDate, "yyyy-MM-dd");
      const { data: uberReceipts, error: uberError } = await supabase
        .from("driver_daily_receipts")
        .select("date, amount, driver_id")
        .gte("date", startStr)
        .lte("date", endStr);

      if (uberError) throw uberError;

      // Aggregate UBER by date
      const uberByDate = new Map<string, number>();
      (uberReceipts || []).forEach(r => {
        const existing = uberByDate.get(r.date) || 0;
        uberByDate.set(r.date, existing + Number(r.amount || 0));
      });

      // Get all days in the range
      const days = eachDayOfInterval({ start: startDate, end: endDate });
      
      // Group rides by date
      const dailyMap = new Map<string, DailyRevenue>();
      const driverTotals = new Map<string, { revenue: number; count: number; driverName: string }>();

      days.forEach(day => {
        const dateKey = format(day, "yyyy-MM-dd");
        dailyMap.set(dateKey, {
          date: dateKey,
          totalRevenue: 0,
          fradesRevenue: 0,
          uberRevenue: 0,
          rideCount: 0,
          averagePrice: 0,
          driverBreakdown: {},
          paymentMethodBreakdown: {},
        });
      });

      (rides || []).forEach(ride => {
        if (!ride.completed_at) return;
        
        const dateKey = format(new Date(ride.completed_at), "yyyy-MM-dd");
        const daily = dailyMap.get(dateKey);
        if (!daily) return;

        const price = ride.price || 0;
        daily.totalRevenue += price;
        daily.rideCount++;

        // Driver breakdown
        const driverId = ride.driver_id || "unassigned";
        const driverData = ride.driver as unknown as { id: string; profile: { full_name: string | null } | null } | null;
        const driverName = driverData?.profile?.full_name || "Niet toegewezen";
        
        if (!daily.driverBreakdown[driverId]) {
          daily.driverBreakdown[driverId] = { revenue: 0, count: 0, driverName };
        }
        daily.driverBreakdown[driverId].revenue += price;
        daily.driverBreakdown[driverId].count++;

        // Driver totals
        if (!driverTotals.has(driverId)) {
          driverTotals.set(driverId, { revenue: 0, count: 0, driverName });
        }
        const driverTotal = driverTotals.get(driverId)!;
        driverTotal.revenue += price;
        driverTotal.count++;

        // Payment method breakdown
        const paymentMethod = ride.payment_method || "unknown";
        if (!daily.paymentMethodBreakdown[paymentMethod]) {
          daily.paymentMethodBreakdown[paymentMethod] = { revenue: 0, count: 0 };
        }
        daily.paymentMethodBreakdown[paymentMethod].revenue += price;
        daily.paymentMethodBreakdown[paymentMethod].count++;
      });

      // Add UBER revenue per day and calculate averages
      dailyMap.forEach(daily => {
        daily.fradesRevenue = daily.totalRevenue;
        daily.uberRevenue = uberByDate.get(daily.date) || 0;
        daily.totalRevenue = daily.fradesRevenue + daily.uberRevenue;
        daily.averagePrice = daily.rideCount > 0 ? daily.fradesRevenue / daily.rideCount : 0;
      });

      const dailyArray = Array.from(dailyMap.values()).sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      // Calculate summary
      const totalRevenue = dailyArray.reduce((sum, d) => sum + d.totalRevenue, 0);
      const fradesRevenue = dailyArray.reduce((sum, d) => sum + d.fradesRevenue, 0);
      const uberRevenueTotal = dailyArray.reduce((sum, d) => sum + d.uberRevenue, 0);
      const totalRides = dailyArray.reduce((sum, d) => sum + d.rideCount, 0);
      const daysWithRevenue = dailyArray.filter(d => d.totalRevenue > 0).length;
      const averagePerDay = daysWithRevenue > 0 ? totalRevenue / daysWithRevenue : 0;
      
      const bestDay = dailyArray.reduce<{ date: string; revenue: number } | null>(
        (best, day) => {
          if (!best || day.totalRevenue > best.revenue) {
            return { date: day.date, revenue: day.totalRevenue };
          }
          return best;
        },
        null
      );

      return {
        daily: dailyArray,
        summary: {
          totalRevenue,
          fradesRevenue,
          uberRevenue: uberRevenueTotal,
          totalRides,
          averagePerDay,
          bestDay,
          driverTotals: Object.fromEntries(driverTotals),
        },
      };
    },
  });
};

export const useMonthlyRevenueDiary = (year: number, month: number) => {
  const startDate = startOfMonth(new Date(year, month, 1));
  const endDate = endOfMonth(startDate);
  return useRevenueDiary(startDate, endDate);
};
