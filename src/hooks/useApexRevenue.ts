import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ApexLine } from "@/lib/companyOverview";

export interface ApexRevenueRow { id: string; month: string; brand: string; description: string | null; amount: number; driver_id: string | null }

export const apexTable = () => supabase.from("apex_revenue");

/** All APEX revenue lines (a few per month, so no paging needed below 1,000 rows/year for years). */
export const useApexRevenue = () =>
  useQuery({
    queryKey: ["apex-revenue"],
    refetchInterval: 5 * 60_000,
    queryFn: async (): Promise<ApexRevenueRow[]> => {
      const { data, error } = await apexTable().select("id, month, brand, description, amount, driver_id").order("month", { ascending: false }).order("created_at");
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
    },
  });

export const toApexLines = (rows: ApexRevenueRow[]): ApexLine[] =>
  rows.map((r) => ({ monthKey: r.month.slice(0, 7), brand: r.brand, amount: r.amount, driver_id: r.driver_id }));
