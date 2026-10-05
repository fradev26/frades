import { useQuery } from "@tanstack/react-query";
import { formatInTimeZone } from "date-fns-tz";
import { supabase } from "@/integrations/supabase/client";
import { getOperationalDayStart, getOperationalMonthRange, getOperationalDateString, OPERATIONAL_TZ } from "@/lib/operationalTime";
import type { ProfCost, ProfDriver, ProfReceipt, ProfRide } from "@/lib/profitability";

export const monthKeyOf = (year: number, month: number) => `${year}-${String(month + 1).padStart(2, "0")}`;
const opMonthKey = (iso: string) => formatInTimeZone(getOperationalDayStart(new Date(iso)), OPERATIONAL_TZ, "yyyy-MM");

/** Loads drivers, rides, UBER receipts and costs for `months` months ending at (year, month). */
export const useProfitability = (year: number, month: number, months: number) => {
  return useQuery({
    queryKey: ["profitability", year, month, months],
    queryFn: async () => {
      const first = new Date(Date.UTC(year, month - (months - 1), 1));
      const fy = first.getUTCFullYear(), fm = first.getUTCMonth();
      const start = getOperationalMonthRange(fy, fm).start;
      const end = getOperationalMonthRange(year, month).end;
      const monthKeys: string[] = [];
      for (let i = 0; i < months; i++) {
        const d = new Date(Date.UTC(fy, fm + i, 1));
        monthKeys.push(monthKeyOf(d.getUTCFullYear(), d.getUTCMonth()));
      }

      const [dRes, rRes, uRes, cRes] = await Promise.all([
        supabase.from("drivers").select("id, rating, profile:profiles!drivers_profile_id_fkey(full_name, email)"),
        supabase.from("rides")
          .select("driver_id, status, price, pickup_time, actual_distance_km, estimated_distance_km")
          .in("status", ["completed", "cancelled"])
          .gte("pickup_time", start.toISOString())
          .lte("pickup_time", end.toISOString())
          .limit(10000),
        supabase.from("driver_daily_receipts").select("driver_id, date, amount")
          .gte("date", getOperationalDateString(start)).lte("date", getOperationalDateString(end)),
        supabase.from("monthly_costs").select("month, amount")
          .gte("month", `${monthKeys[0]}-01`).lte("month", `${monthKeys[monthKeys.length - 1]}-01`),
      ]);
      for (const r of [dRes, rRes, uRes, cRes]) if (r.error) throw r.error;

      const drivers: ProfDriver[] = (dRes.data ?? []).map((d: any) => ({
        id: d.id,
        name: d.profile?.full_name || d.profile?.email || "Onbekend",
        rating: Number(d.rating || 0),
      })).sort((a, b) => a.name.localeCompare(b.name));
      const rides: ProfRide[] = (rRes.data ?? []).map((r) => ({
        driver_id: r.driver_id, status: r.status, price: r.price, monthKey: opMonthKey(r.pickup_time),
        km: r.actual_distance_km ?? r.estimated_distance_km,
      }));
      const receipts: ProfReceipt[] = (uRes.data ?? []).map((r) => ({
        driver_id: r.driver_id, monthKey: r.date.slice(0, 7), amount: Number(r.amount || 0),
      }));
      const costs: ProfCost[] = (cRes.data ?? []).map((c) => ({ monthKey: c.month.slice(0, 7), amount: Number(c.amount) }));
      return { drivers, rides, receipts, costs, monthKeys };
    },
  });
};

export interface CostLine { id: string; month: string; category: string; description: string | null; amount: number }

export const useMonthlyCosts = (monthDate: string) =>
  useQuery({
    queryKey: ["monthly-costs", monthDate],
    queryFn: async (): Promise<CostLine[]> => {
      const { data, error } = await supabase.from("monthly_costs")
        .select("id, month, category, description, amount").eq("month", monthDate).order("created_at");
      if (error) throw error;
      return (data ?? []).map((c) => ({ ...c, amount: Number(c.amount) }));
    },
  });
