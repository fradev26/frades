import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  getOperationalDayStart,
  getOperationalDayEnd,
  getOperationalWeekStart,
  getOperationalWeekEnd,
  getOperationalMonthStart,
  getOperationalMonthEnd,
  getPreviousOperationalDayStart,
  getPreviousOperationalWeekStart,
  getPreviousOperationalMonthStart,
} from "@/lib/operationalTime";

interface AdminStats {
  revenueToday: number;
  revenueYesterday: number;
  revenueThisWeek: number;
  revenueLastWeek: number;
  revenueThisMonth: number;
  revenueLastMonth: number;
  activeRides: number;
  ridesToday: number;
  ridesThisMonth: number;
  ridesLastMonth: number;
  completedRidesToday: number;
  averageRidePrice: number;
  averageRidePriceLastMonth: number;
  onlineDrivers: number;
  totalDrivers: number;
  activeCustomers: number;
  totalCustomers: number;
  newCustomersThisMonth: number;
  newCustomersLastMonth: number;
  totalWalletBalance: number;
  walletCustomerCount: number;
  openInvoicesAmount: number;
  openInvoicesCount: number;
  averageRating: number;
  totalRatedRides: number;
  cancelledRides: number;
  totalRides: number;
  cancelledRidesLastMonth: number;
  totalRidesLastMonth: number;
}

export const useAdminStats = () => {
  return useQuery({
    queryKey: ["admin-stats"],
    queryFn: async (): Promise<AdminStats> => {
      const now = new Date();
      const todayStart = getOperationalDayStart(now).toISOString();
      const todayEnd = getOperationalDayEnd(now).toISOString();
      const yesterdayStart = getPreviousOperationalDayStart(now).toISOString();
      const weekStart = getOperationalWeekStart(now).toISOString();
      const lastWeekStartStr = getPreviousOperationalWeekStart(now).toISOString();
      const monthStart = getOperationalMonthStart(now).toISOString();
      const monthEnd = getOperationalMonthEnd(now).toISOString();
      const lastMonthStart = getPreviousOperationalMonthStart(now).toISOString();
      const lastMonthEnd = monthStart;
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000).toISOString();

      // Pre-fetch non-customer user IDs (drivers & admins) to exclude from customer counts
      const { data: nonCustomerRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["admin", "driver"]);
      const nonCustomerIds = [...new Set((nonCustomerRoles || []).map(r => r.user_id))];

      // Parallel queries for performance
      const [
        revenueTodayResult,
        revenueYesterdayResult,
        revenueThisWeekResult,
        revenueLastWeekResult,
        revenueThisMonthResult,
        revenueLastMonthResult,
        activeRidesResult,
        ridesTodayResult,
        ridesThisMonthResult,
        ridesLastMonthResult,
        onlineDriversResult,
        totalDriversResult,
        activeCustomersResult,
        newCustomersThisMonthResult,
        newCustomersLastMonthResult,
        totalCustomersResult,
        walletBalanceResult,
        openInvoicesResult,
        ratingsResult,
        cancelledThisMonthResult,
        cancelledLastMonthResult,
      ] = await Promise.all([
        // Revenue today
        supabase
          .from("rides")
          .select("price")
          .eq("status", "completed")
          .gte("completed_at", todayStart),
        // Revenue yesterday
        supabase
          .from("rides")
          .select("price")
          .eq("status", "completed")
          .gte("completed_at", yesterdayStart)
          .lt("completed_at", todayStart),
        // Revenue this week
        supabase
          .from("rides")
          .select("price")
          .eq("status", "completed")
          .gte("completed_at", weekStart),
        // Revenue last week
        supabase
          .from("rides")
          .select("price")
          .eq("status", "completed")
          .gte("completed_at", lastWeekStartStr)
          .lt("completed_at", weekStart),
        // Revenue this month
        supabase
          .from("rides")
          .select("price")
          .eq("status", "completed")
          .gte("completed_at", monthStart),
        // Revenue last month
        supabase
          .from("rides")
          .select("price")
          .eq("status", "completed")
          .gte("completed_at", lastMonthStart)
          .lt("completed_at", monthStart),
        // Active rides
        supabase
          .from("rides")
          .select("id", { count: "exact", head: true })
          .eq("status", "in_progress"),
        // Rides today (all)
        supabase
          .from("rides")
          .select("id, status", { count: "exact" })
          .gte("created_at", todayStart),
        // Rides this month
        supabase
          .from("rides")
          .select("id", { count: "exact", head: true })
          .gte("created_at", monthStart),
        // Rides last month
        supabase
          .from("rides")
          .select("id", { count: "exact", head: true })
          .gte("created_at", lastMonthStart)
          .lt("created_at", monthStart),
        // Online drivers
        supabase
          .from("drivers")
          .select("id", { count: "exact", head: true })
          .eq("status", "online"),
        // Total drivers
        supabase
          .from("drivers")
          .select("id", { count: "exact", head: true }),
        // Active customers (with ride in last 30 days)
        supabase
          .from("rides")
          .select("customer_id")
          .gte("created_at", thirtyDaysAgo)
          .not("customer_id", "is", null),
        // New customers this month (only pure customers, exclude drivers/admins)
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .gte("created_at", monthStart)
          .not("id", "in", `(${nonCustomerIds.join(",")})`),
        // New customers last month (only pure customers, exclude drivers/admins)
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .gte("created_at", lastMonthStart)
          .lt("created_at", monthStart)
          .not("id", "in", `(${nonCustomerIds.join(",")})`)
          ,
        // Total customers (all pure customers, exclude drivers/admins)
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .not("id", "in", `(${nonCustomerIds.join(",")})`),
        // Wallet balances
        supabase
          .from("wallet_balances")
          .select("balance"),
        // Open invoices
        supabase
          .from("invoices")
          .select("total_amount")
          .eq("status", "pending"),
        // Driver ratings
        supabase
          .from("drivers")
          .select("rating, total_rides"),
        // Cancelled this month
        supabase
          .from("rides")
          .select("id", { count: "exact", head: true })
          .eq("status", "cancelled")
          .gte("created_at", monthStart),
        // Cancelled last month
        supabase
          .from("rides")
          .select("id", { count: "exact", head: true })
          .eq("status", "cancelled")
          .gte("created_at", lastMonthStart)
          .lt("created_at", monthStart),
      ]);

      // Calculate sums
      const sumPrices = (data: { price: number | null }[] | null) =>
        (data || []).reduce((sum, r) => sum + (r.price || 0), 0);

      const revenueToday = sumPrices(revenueTodayResult.data);
      const revenueYesterday = sumPrices(revenueYesterdayResult.data);
      const revenueThisWeek = sumPrices(revenueThisWeekResult.data);
      const revenueLastWeek = sumPrices(revenueLastWeekResult.data);
      const revenueThisMonth = sumPrices(revenueThisMonthResult.data);
      const revenueLastMonth = sumPrices(revenueLastMonthResult.data);

      const ridesTodayData = ridesTodayResult.data || [];
      const completedRidesToday = ridesTodayData.filter(r => r.status === "completed").length;

      // Active customers (unique)
      const uniqueCustomers = new Set(
        (activeCustomersResult.data || []).map(r => r.customer_id).filter(Boolean)
      );

      // Wallet totals
      const walletData = walletBalanceResult.data || [];
      const totalWalletBalance = walletData.reduce((sum, w) => sum + (w.balance || 0), 0);

      // Open invoices
      const invoiceData = openInvoicesResult.data || [];
      const openInvoicesAmount = invoiceData.reduce((sum, i) => sum + (i.total_amount || 0), 0);

      // Ratings
      const ratingsData = ratingsResult.data || [];
      const totalRatedRides = ratingsData.reduce((sum, d) => sum + (d.total_rides || 0), 0);
      const weightedRating = ratingsData.reduce((sum, d) => sum + ((d.rating || 0) * (d.total_rides || 0)), 0);
      const averageRating = totalRatedRides > 0 ? weightedRating / totalRatedRides : 0;

      // Average ride price
      const thisMonthRides = revenueThisMonthResult.data || [];
      const lastMonthRides = revenueLastMonthResult.data || [];
      const averageRidePrice = thisMonthRides.length > 0 ? revenueThisMonth / thisMonthRides.length : 0;
      const averageRidePriceLastMonth = lastMonthRides.length > 0 ? revenueLastMonth / lastMonthRides.length : 0;

      return {
        revenueToday,
        revenueYesterday,
        revenueThisWeek,
        revenueLastWeek,
        revenueThisMonth,
        revenueLastMonth,
        activeRides: activeRidesResult.count || 0,
        ridesToday: ridesTodayResult.count || 0,
        ridesThisMonth: ridesThisMonthResult.count || 0,
        ridesLastMonth: ridesLastMonthResult.count || 0,
        completedRidesToday,
        averageRidePrice,
        averageRidePriceLastMonth,
        onlineDrivers: onlineDriversResult.count || 0,
        totalDrivers: totalDriversResult.count || 0,
        activeCustomers: uniqueCustomers.size,
        totalCustomers: totalCustomersResult.count || 0,
        newCustomersThisMonth: newCustomersThisMonthResult.count || 0,
        newCustomersLastMonth: newCustomersLastMonthResult.count || 0,
        totalWalletBalance,
        walletCustomerCount: walletData.length,
        openInvoicesAmount,
        openInvoicesCount: invoiceData.length,
        averageRating,
        totalRatedRides,
        cancelledRides: cancelledThisMonthResult.count || 0,
        totalRides: ridesThisMonthResult.count || 0,
        cancelledRidesLastMonth: cancelledLastMonthResult.count || 0,
        totalRidesLastMonth: ridesLastMonthResult.count || 0,
      };
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });
};
