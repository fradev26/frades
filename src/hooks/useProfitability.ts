import { useQuery } from "@tanstack/react-query";
import { formatInTimeZone } from "date-fns-tz";
import { supabase } from "@/integrations/supabase/client";
import { getOperationalDayStart, getOperationalMonthRange, getOperationalDateString, OPERATIONAL_TZ } from "@/lib/operationalTime";
import type { ProfCost, ProfDriver, ProfReceipt, ProfRide, ProfSplit, ProfExternal, CostAllocation } from "@/lib/profitability";
import { fetchAllPages } from "@/lib/fetchAllPages";

export const monthKeyOf = (year: number, month: number) => `${year}-${String(month + 1).padStart(2, "0")}`;
const opMonthKey = (iso: string) => formatInTimeZone(getOperationalDayStart(new Date(iso)), OPERATIONAL_TZ, "yyyy-MM");

/** Loads drivers, rides, UBER receipts, costs and cost-split periods from (fromYear, fromMonth) to (year, month). */
export const useProfitability = (fromYear: number, fromMonth: number, year: number, month: number) => {
  return useQuery({
    queryKey: ["profitability", fromYear, fromMonth, year, month],
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const fy = fromYear, fm = fromMonth;
      const months = Math.max(1, (year - fy) * 12 + (month - fm) + 1);
      const start = getOperationalMonthRange(fy, fm).start;
      const end = getOperationalMonthRange(year, month).end;
      const monthKeys: string[] = [];
      for (let i = 0; i < months; i++) {
        const d = new Date(Date.UTC(fy, fm + i, 1));
        monthKeys.push(monthKeyOf(d.getUTCFullYear(), d.getUTCMonth()));
      }

      const nextMonth = monthKeyOf(year + (month === 11 ? 1 : 0), (month + 1) % 12) + "-01";
      const [dRes, rides0, receipts0, costs0, sRes, eRes] = await Promise.all([
        supabase.from("drivers").select("id, rating, profile:profiles!drivers_profile_id_fkey(full_name, email)"),
        fetchAllPages((from, to) => supabase.from("rides")
          .select("id, driver_id, status, price, pickup_time")
          .in("status", ["completed", "cancelled"])
          .gte("pickup_time", start.toISOString())
          .lte("pickup_time", end.toISOString())
          .order("id").range(from, to)),
        fetchAllPages((from, to) => supabase.from("driver_daily_receipts").select("id, driver_id, date, amount, hours_worked, km_driven")
          .gte("date", `${monthKeys[0]}-01`).lt("date", nextMonth).order("id").range(from, to)),
        fetchAllPages((from, to) => supabase.from("monthly_costs").select("id, month, amount, driver_id, allocation, activity")
          .gte("month", `${monthKeys[0]}-01`).lte("month", `${monthKeys[monthKeys.length - 1]}-01`).order("id").range(from, to)),
        supabase.from("cost_split_periods").select("start_month, end_month, driver_ids, car_base_driver_id").order("start_month"),
        supabase.from("monthly_external_revenue").select("driver_id, start_month, end_month, amount")
          .lte("start_month", `${monthKeys[monthKeys.length - 1]}-01`).gte("end_month", `${monthKeys[0]}-01`),
      ]);
      for (const r of [dRes, sRes, eRes]) if (r.error) throw r.error;
      const rRes = { data: rides0 }, uRes = { data: receipts0 }, cRes = { data: costs0 };

      const drivers: ProfDriver[] = (dRes.data ?? []).map((d: any) => ({
        id: d.id,
        name: d.profile?.full_name || d.profile?.email || "Onbekend",
        rating: Number(d.rating || 0),
      })).sort((a, b) => a.name.localeCompare(b.name));
      const rides: ProfRide[] = (rRes.data ?? []).map((r) => ({
        driver_id: r.driver_id, status: r.status, price: r.price, monthKey: opMonthKey(r.pickup_time),
      }));
      const receipts: ProfReceipt[] = (uRes.data ?? []).map((r) => ({
        driver_id: r.driver_id, monthKey: r.date.slice(0, 7), amount: Number(r.amount || 0), hours_worked: r.hours_worked, km: r.km_driven == null ? null : Number(r.km_driven),
      }));
      const costs: ProfCost[] = (cRes.data ?? []).map((c) => ({ monthKey: c.month.slice(0, 7), amount: Number(c.amount), driver_id: c.driver_id, allocation: c.allocation as CostAllocation, activity: c.activity }));
      const splits: ProfSplit[] = (sRes.data ?? []).map((p) => ({
        startKey: p.start_month.slice(0, 7), endKey: p.end_month ? p.end_month.slice(0, 7) : null, driverIds: p.driver_ids ?? [], carBaseId: p.car_base_driver_id,
      }));
      const external: ProfExternal[] = (eRes.data ?? []).map((e) => ({ driver_id: e.driver_id, startKey: e.start_month.slice(0, 7), endKey: e.end_month.slice(0, 7), amount: Number(e.amount) }));
      return { drivers, rides, receipts, costs, splits, external, monthKeys };
    },
  });
};

export interface CostLine { id: string; month: string; category: string; description: string | null; amount: number; driver_id: string | null; allocation: CostAllocation; activity: string | null }

export const useMonthlyCosts = (monthDate: string) =>
  useQuery({
    queryKey: ["monthly-costs", monthDate],
    queryFn: async (): Promise<CostLine[]> => {
      const { data, error } = await supabase.from("monthly_costs")
        .select("id, month, category, description, amount, driver_id, allocation, activity").eq("month", monthDate).order("created_at");
      if (error) throw error;
      return (data ?? []).map((c) => ({ ...c, amount: Number(c.amount), allocation: c.allocation as CostAllocation }));
    },
  });

export interface SplitPeriod { id: string; start_month: string; end_month: string | null; driver_ids: string[]; car_base_driver_id: string | null }
export const useCostSplitPeriods = () =>
  useQuery({
    queryKey: ["cost-split-periods"],
    queryFn: async (): Promise<SplitPeriod[]> => {
      const { data, error } = await supabase.from("cost_split_periods").select("id, start_month, end_month, driver_ids, car_base_driver_id").order("start_month");
      if (error) throw error;
      return (data ?? []).map((p) => ({ ...p, driver_ids: p.driver_ids ?? [] }));
    },
  });

/** First month (yyyy-MM) with any ride, receipt, cost, external or APEX revenue. */
export const useFirstDataMonth = () =>
  useQuery({
    queryKey: ["profitability-first-month"],
    queryFn: async (): Promise<string | null> => {
      const [r, u, c, e, a] = await Promise.all([
        supabase.from("rides").select("pickup_time").in("status", ["completed", "cancelled"]).order("pickup_time").limit(1),
        supabase.from("driver_daily_receipts").select("date").order("date").limit(1),
        supabase.from("monthly_costs").select("month").order("month").limit(1),
        supabase.from("monthly_external_revenue").select("start_month").order("start_month").limit(1),
        supabase.from("apex_revenue").select("month").order("month").limit(1),
      ]);
      const keys = [
        r.data?.[0]?.pickup_time ? opMonthKey(r.data[0].pickup_time) : null,
        u.data?.[0]?.date?.slice(0, 7), c.data?.[0]?.month?.slice(0, 7), e.data?.[0]?.start_month?.slice(0, 7), a.data?.[0]?.month?.slice(0, 7),
      ].filter(Boolean) as string[];
      return keys.length ? keys.sort()[0] : null;
    },
  });

export interface ExternalLine { id: string; start_month: string; end_month: string; driver_id: string; source: string; description: string | null; amount: number; sync_source: string | null }
export const useExternalRevenue = () =>
  useQuery({
    queryKey: ["monthly-external-revenue"],
    queryFn: async (): Promise<ExternalLine[]> => {
      const { data, error } = await supabase.from("monthly_external_revenue")
        .select("id, start_month, end_month, driver_id, source, description, amount, sync_source").order("start_month", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((e) => ({ ...e, amount: Number(e.amount) }));
    },
  });

/** Receipts of the month (plus previous month for continuity) with odometer data. */
export const useMonthlyCostKm = (monthDate: string) => useQuery({
  queryKey: ["monthly-cost-km", monthDate], refetchInterval: 5 * 60_000,
  queryFn: async () => {
    const [y, m] = monthDate.slice(0, 7).split("-").map(Number);
    const end = monthKeyOf(y + (m === 12 ? 1 : 0), m % 12) + "-01";
    const prev = monthKeyOf(y - (m === 1 ? 1 : 0), m === 1 ? 11 : m - 2) + "-01";
    const { data, error } = await supabase.from("driver_daily_receipts").select("id, driver_id, date, vehicle_id, odometer_start, odometer_end, km_driven, hours_worked").gte("date", prev).lt("date", end).limit(10000);
    if (error) throw error;
    return (data ?? []).map((r) => ({ ...r, odometer_start: r.odometer_start == null ? null : Number(r.odometer_start), odometer_end: r.odometer_end == null ? null : Number(r.odometer_end), monthKey: r.date.slice(0, 7), amount: 0, km: r.km_driven == null ? null : Number(r.km_driven) }));
  },
});

export const useVehicleNames = () => useQuery({
  queryKey: ["vehicle-names"],
  queryFn: async () => {
    const { data, error } = await supabase.from("vehicles").select("id, license_plate, brand, model");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((v) => [v.id, `${[v.brand, v.model].filter(Boolean).join(" ")} (${v.license_plate})`])) as Record<string, string>;
  },
});
