import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPages } from "@/lib/fetchAllPages";
import { exclVat } from "@/lib/profitability";
import { formatLocalISOString, revenueRange } from "@/lib/driverRevenue";
import type { EarningsPeriod } from "./useDriverEarnings";

export function useCompanyRevenue(period: EarningsPeriod) {
  return useQuery({
    queryKey: ["company-revenue", period],
    queryFn: async () => {
      const range = revenueRange(period);
      const [rides, receipts] = await Promise.all([
        fetchAllPages((from, to) => supabase.from("rides").select("id, price, driver_id").eq("status", "completed")
          .gte("pickup_time", formatLocalISOString(range.start ?? range.end)).lte("pickup_time", formatLocalISOString(range.end)).order("id").range(from, to)),
        fetchAllPages((from, to) => supabase.from("driver_daily_receipts").select("id, amount, driver_id")
          .gte("date", range.receiptStart ?? range.receiptEnd).lte("date", range.receiptEnd).order("id").range(from, to)),
      ]);
      const fradesRevenue = exclVat(rides.reduce((s, r) => s + (r.price || 0), 0));
      const fradesRides = rides.length;
      const uberRevenue = exclVat(receipts.reduce((s, r) => s + (r.amount || 0), 0));
      const totalRevenue = fradesRevenue + uberRevenue;

      const driverIds = new Set([
        ...(rides || []).map(r => r.driver_id).filter(Boolean),
        ...(receipts || []).map(r => r.driver_id).filter(Boolean),
      ]);

      return {
        totalRevenue,
        fradesRevenue,
        uberRevenue,
        fradesRides,
        activeDrivers: driverIds.size,
      };
    },
  });
}
