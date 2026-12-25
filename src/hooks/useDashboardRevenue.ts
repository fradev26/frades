import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPages } from "@/lib/fetchAllPages";
import { getOperationalDateString, getOperationalDayStart, getOperationalWeekStart } from "@/lib/operationalTime";
import { overviewMonth } from "@/lib/companyOverview";
import { lastDates, taxiRevenueOn, type DailyAmount } from "@/lib/dailyRevenue";
import { monthKeyOf, useProfitability } from "@/hooks/useProfitability";
import { toApexLines, useApexRevenue } from "@/hooks/useApexRevenue";

const TREND_DAYS = 30;

const useDailyTaxiRevenue = (today: string) =>
  useQuery({
    queryKey: ["daily-taxi-revenue", today],
    refetchInterval: 5 * 60_000,
    queryFn: async (): Promise<DailyAmount[]> => {
      const from = lastDates(today, TREND_DAYS)[0];
      // One day extra on the ride side; rides are matched to their operational day below.
      const since = new Date(getOperationalDayStart().getTime() - TREND_DAYS * 86_400_000).toISOString();
      const [rides, receipts] = await Promise.all([
        fetchAllPages((a, b) => supabase.from("rides").select("id, price, pickup_time")
          .eq("status", "completed").not("driver_id", "is", null).gte("pickup_time", since).order("id").range(a, b)),
        fetchAllPages((a, b) => supabase.from("driver_daily_receipts").select("id, date, amount")
          .gte("date", from).order("id").range(a, b)),
      ]);
      return [
        ...rides.map((r) => ({ date: getOperationalDateString(new Date(r.pickup_time)), amount: Number(r.price || 0) })),
        ...receipts.map((r) => ({ date: r.date, amount: Number(r.amount || 0) })),
      ];
    },
  });

/** Revenue for the admin dashboard, excl. BTW. Months equal the overview and "Kost / Opbrengst"; days and weeks are taxi only. */
export const useDashboardRevenue = () => {
  const today = getOperationalDateString(new Date());
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1];
  const prev = month === 0 ? { y: year - 1, m: 11 } : { y: year, m: month - 1 };
  const profit = useProfitability(prev.y, prev.m, year, month);
  const apex = useApexRevenue();
  const daily = useDailyTaxiRevenue(today);

  const data = useMemo(() => {
    if (!profit.data || !apex.data || !daily.data) return null;
    const lines = toApexLines(apex.data);
    const amounts = daily.data;
    const week = lastDates(today, 7).filter((d) => d >= getOperationalDateString(getOperationalWeekStart(new Date())));
    return {
      today: taxiRevenueOn([today], amounts),
      yesterday: taxiRevenueOn([lastDates(today, 2)[0]], amounts),
      week: taxiRevenueOn(week, amounts),
      month: overviewMonth(monthKeyOf(year, month), profit.data, lines),
      lastMonth: overviewMonth(monthKeyOf(prev.y, prev.m), profit.data, lines),
      trend: lastDates(today, TREND_DAYS).map((d) => ({ date: `${d.slice(8)}/${d.slice(5, 7)}`, revenue: taxiRevenueOn([d], amounts) })),
    };
  }, [profit.data, apex.data, daily.data, today, year, month, prev.y, prev.m]);

  return { data, isLoading: profit.isLoading || apex.isLoading || daily.isLoading, isError: profit.isError || apex.isError || daily.isError };
};
