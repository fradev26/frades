import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { ApexLine } from "@/lib/companyOverview";

export interface ApexRevenueRow { id: string; month: string; brand: string; description: string | null; amount: number }

// apex_revenue is new; until the generated Supabase types include it we use an untyped client.
export const apexTable = () => (supabase as unknown as SupabaseClient).from("apex_revenue");

/** All APEX revenue lines (a few per month, so no paging needed below 1,000 rows/year for years). */
export const useApexRevenue = () =>
  useQuery({
    queryKey: ["apex-revenue"],
    refetchInterval: 5 * 60_000,
    queryFn: async (): Promise<ApexRevenueRow[]> => {
      const { data, error } = await apexTable().select("id, month, brand, description, amount").order("month", { ascending: false }).order("created_at");
      if (error) throw error;
      return (data ?? []).map((r: ApexRevenueRow) => ({ ...r, amount: Number(r.amount) }));
    },
  });

export const toApexLines = (rows: ApexRevenueRow[]): ApexLine[] =>
  rows.map((r) => ({ monthKey: r.month.slice(0, 7), brand: r.brand, amount: r.amount }));
