import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getOperationalDayEnd, getOperationalDayStart, getOperationalMonthEnd, getOperationalMonthStart } from "@/lib/operationalTime";

/** Ride counts and open invoices for the taxi block on the admin dashboard. */
export const useTaxiToday = () =>
  useQuery({
    queryKey: ["taxi-today"],
    refetchInterval: 2 * 60_000,
    queryFn: async () => {
      const now = new Date();
      const rides = () => supabase.from("rides").select("id", { count: "exact", head: true });
      const [today, active, month, invoices] = await Promise.all([
        rides().neq("status", "cancelled").gte("pickup_time", getOperationalDayStart(now).toISOString()).lte("pickup_time", getOperationalDayEnd(now).toISOString()),
        rides().eq("status", "in_progress"),
        rides().eq("status", "completed").gte("pickup_time", getOperationalMonthStart(now).toISOString()).lte("pickup_time", getOperationalMonthEnd(now).toISOString()),
        supabase.from("invoices").select("total_amount").in("status", ["pending", "overdue"]),
      ]);
      for (const r of [today, active, month, invoices]) if (r.error) throw r.error;
      return {
        ridesToday: today.count ?? 0, activeRides: active.count ?? 0, ridesThisMonth: month.count ?? 0,
        openInvoices: (invoices.data ?? []).length,
        openInvoicesAmount: (invoices.data ?? []).reduce((s, i) => s + Number(i.total_amount || 0), 0),
      };
    },
  });
