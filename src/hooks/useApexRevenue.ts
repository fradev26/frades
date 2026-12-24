import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ApexLine } from "@/lib/companyOverview";

export interface ApexRevenueRow { id: string; month: string; brand: string; description: string | null; amount: number; source: string }

export const apexTable = () => supabase.from("apex_revenue");

/** All APEX revenue lines (a few per month, so no paging needed below 1,000 rows/year for years). */
export const useApexRevenue = () =>
  useQuery({
    queryKey: ["apex-revenue"],
    refetchInterval: 5 * 60_000,
    queryFn: async (): Promise<ApexRevenueRow[]> => {
      const { data, error } = await apexTable().select("id, month, brand, description, amount, source").order("month", { ascending: false }).order("created_at");
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
    },
  });

export const toApexLines = (rows: ApexRevenueRow[]): ApexLine[] =>
  rows.map((r) => ({ monthKey: r.month.slice(0, 7), brand: r.brand, amount: r.amount }));

/** Tracker revenue comes in automatically from this month on; earlier months were entered as external revenue. */
export const TRACKER_SYNC_FROM = "2026-11";

export const useTrackerSyncStatus = () =>
  useQuery({
    queryKey: ["tracker-sync-status"],
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("revenue_sync_status").select("last_success_at, last_error").eq("source", "apex_tracker").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/** Fetches the paid Tracker invoices now instead of waiting for the hourly run. */
export const syncTrackerRevenue = async () => {
  const { error } = await supabase.functions.invoke("sync-tracker-revenue");
  if (error) throw error;
};
