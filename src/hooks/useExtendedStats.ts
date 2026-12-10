import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  getOperationalMonthStart,
  getOperationalMonthEnd,
  getPreviousOperationalMonthStart,
  getOperationalWeekStart,
  getOperationalDateString,
} from "@/lib/operationalTime";

interface ExtendedStats {
  // Driver status breakdown
  driversOnline: number;
  driversOnRide: number;
  driversOnBreak: number;
  driversOffline: number;
  
  // Rides status breakdown
  ridesCompleted: number;
  ridesInProgress: number;
  ridesPending: number;
  ridesCancelled: number;
  
  // Weekly rides
  ridesThisWeek: number;
  
  // Invoice breakdown
  paidInvoicesAmount: number;
  paidInvoicesCount: number;
  overdueInvoicesAmount: number;
  overdueInvoicesCount: number;
  
  // Rating distribution
  ratingDistribution: {
    five: number;
    four: number;
    three: number;
    twoOrLess: number;
  };
  
  // Cancellation comparison
  previousCancellationRate: number;

  // Uber revenue
  uberRevenueThisMonth: number;
}

export const useExtendedStats = () => {
  return useQuery({
    queryKey: ["extended-admin-stats"],
    queryFn: async (): Promise<ExtendedStats> => {
      const now = new Date();
      const monthStart = getOperationalMonthStart(now).toISOString();
      const lastMonthStart = getPreviousOperationalMonthStart(now).toISOString();
      const weekStart = getOperationalWeekStart(now).toISOString();

      const monthEndDate = getOperationalDateString(getOperationalMonthEnd(now));
      const monthStartDate = getOperationalDateString(getOperationalMonthStart(now));

      const [
        driversResult,
        ridesStatusResult,
        weeklyRidesResult,
        invoicesResult,
        ratingsResult,
        lastMonthRidesResult,
        uberReceiptsResult,
      ] = await Promise.all([
        // Driver status breakdown
        supabase
          .from("drivers")
          .select("status"),
        // Current month rides by status
        supabase
          .from("rides")
          .select("status")
          .gte("created_at", monthStart),
        // Weekly rides
        supabase
          .from("rides")
          .select("id", { count: "exact", head: true })
          .gte("created_at", weekStart),
        // All invoices
        supabase
          .from("invoices")
          .select("status, total_amount"),
        // Rating distribution
        supabase
          .from("ride_ratings")
          .select("rating"),
        // Last month rides for cancellation comparison
        supabase
          .from("rides")
          .select("status")
          .gte("created_at", lastMonthStart)
          .lt("created_at", monthStart),
        // Uber receipts this month
        supabase
          .from("driver_daily_receipts")
          .select("amount")
          .gte("date", monthStartDate)
          .lte("date", monthEndDate),
      ]);

      // Process driver statuses
      const drivers = driversResult.data || [];
      const driversOnline = drivers.filter(d => d.status === "online").length;
      const driversOnRide = drivers.filter(d => d.status === "on_ride").length;
      const driversOnBreak = drivers.filter(d => d.status === "break").length;
      const driversOffline = drivers.filter(d => d.status === "offline").length;

      // Process ride statuses
      const rides = ridesStatusResult.data || [];
      const ridesCompleted = rides.filter(r => r.status === "completed").length;
      const ridesInProgress = rides.filter(r => r.status === "in_progress").length;
      const ridesPending = rides.filter(r => r.status === "pending" || r.status === "accepted").length;
      const ridesCancelled = rides.filter(r => r.status === "cancelled").length;

      // Process invoices
      const invoices = invoicesResult.data || [];
      const paidInvoices = invoices.filter(i => i.status === "paid");
      const overdueInvoices = invoices.filter(i => i.status === "overdue");
      
      const paidInvoicesAmount = paidInvoices.reduce((sum, i) => sum + (i.total_amount || 0), 0);
      const paidInvoicesCount = paidInvoices.length;
      const overdueInvoicesAmount = overdueInvoices.reduce((sum, i) => sum + (i.total_amount || 0), 0);
      const overdueInvoicesCount = overdueInvoices.length;

      // Process ratings
      const ratings = ratingsResult.data || [];
      const ratingDistribution = {
        five: ratings.filter(r => r.rating === 5).length,
        four: ratings.filter(r => r.rating === 4).length,
        three: ratings.filter(r => r.rating === 3).length,
        twoOrLess: ratings.filter(r => r.rating <= 2).length,
      };

      // Calculate last month cancellation rate
      const lastMonthRides = lastMonthRidesResult.data || [];
      const lastMonthCancelled = lastMonthRides.filter(r => r.status === "cancelled").length;
      // Uber revenue
      const uberRevenueThisMonth = (uberReceiptsResult.data || []).reduce(
        (sum, r) => sum + Number(r.amount || 0), 0
      );

      const previousCancellationRate = lastMonthRides.length > 0 
        ? (lastMonthCancelled / lastMonthRides.length) * 100 
        : 0;

      return {
        driversOnline,
        driversOnRide,
        driversOnBreak,
        driversOffline,
        ridesCompleted,
        ridesInProgress,
        ridesPending,
        ridesCancelled,
        ridesThisWeek: weeklyRidesResult.count || 0,
        paidInvoicesAmount,
        paidInvoicesCount,
        overdueInvoicesAmount,
        overdueInvoicesCount,
        ratingDistribution,
        previousCancellationRate,
        uberRevenueThisMonth,
      };
    },
    refetchInterval: 2 * 60_000,
  });
};
