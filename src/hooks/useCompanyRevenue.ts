import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  getOperationalDayStart,
  getOperationalDayEnd,
  getOperationalWeekStart,
  getOperationalWeekEnd,
  getOperationalMonthStart,
  getOperationalMonthEnd,
  getOperationalDateString,
} from "@/lib/operationalTime";
import { exclVat } from "@/lib/profitability";
import { formatLocalISOString } from "@/lib/driverRevenue";
import type { EarningsPeriod } from "./useDriverEarnings";

export function useCompanyRevenue(period: EarningsPeriod) {
  return useQuery({
    queryKey: ["company-revenue", period],
    queryFn: async () => {
      const now = new Date();
      let start: Date, end: Date;

      if (period === "today") {
        start = getOperationalDayStart(now);
        end = getOperationalDayEnd(now);
      } else if (period === "week") {
        start = getOperationalWeekStart(now);
        end = getOperationalWeekEnd(now);
      } else {
        start = getOperationalMonthStart(now);
        end = getOperationalMonthEnd(now);
      }

      // Frades rides (gegroepeerd op pickup_time)
      const { data: rides } = await supabase
        .from("rides")
        .select("price, driver_id")
        .eq("status", "completed")
        .gte("pickup_time", formatLocalISOString(start))
        .lte("pickup_time", formatLocalISOString(end));

      // Uber receipts
      const { data: receipts } = await supabase
        .from("driver_daily_receipts")
        .select("amount, driver_id")
        .gte("date", getOperationalDateString(start))
        .lte("date", getOperationalDateString(end));

      const fradesRevenue = exclVat((rides || []).reduce((s, r) => s + (r.price || 0), 0));
      const fradesRides = (rides || []).length;
      const uberRevenue = exclVat((receipts || []).reduce((s, r) => s + (r.amount || 0), 0));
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
