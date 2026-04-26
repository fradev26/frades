import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfDay, startOfMonth, endOfDay, endOfMonth } from "date-fns";
import { getBusinessWeekRange } from "@/lib/utils";
import type { EarningsPeriod } from "./useDriverEarnings";

export function useCompanyRevenue(period: EarningsPeriod) {
  return useQuery({
    queryKey: ["company-revenue", period],
    queryFn: async () => {
      const now = new Date();
      let start: Date, end: Date;

      if (period === "today") {
        start = startOfDay(now);
        end = endOfDay(now);
      } else if (period === "week") {
        const range = getBusinessWeekRange(now);
        start = range.start;
        end = range.end;
      } else {
        start = startOfMonth(now);
        end = endOfMonth(now);
      }

      // Frades rides (gegroepeerd op pickup_time)
      const { data: rides } = await supabase
        .from("rides")
        .select("price, driver_id")
        .eq("status", "completed")
        .gte("pickup_time", start.toISOString())
        .lte("pickup_time", end.toISOString());

      // Uber receipts
      const { data: receipts } = await supabase
        .from("driver_daily_receipts")
        .select("amount, driver_id")
        .gte("date", start.toISOString().split("T")[0])
        .lte("date", end.toISOString().split("T")[0]);

      const fradesRevenue = (rides || []).reduce((s, r) => s + (r.price || 0), 0);
      const fradesRides = (rides || []).length;
      const uberRevenue = (receipts || []).reduce((s, r) => s + (r.amount || 0), 0);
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
