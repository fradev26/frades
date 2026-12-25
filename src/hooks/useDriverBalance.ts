import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { BalanceData } from "@/lib/driverBalance";

export const normalize = (raw: unknown): BalanceData => {
  const d = raw as BalanceData;
  return {
    ...d,
    months: (d.months ?? []).map((m) => ({ ...m, shared: Number(m.shared), direct: Number(m.direct), external: Number(m.external) })),
    days: (d.days ?? []).map((x) => ({ ...x, rides: Number(x.rides), receipts: Number(x.receipts), hours: x.hours == null ? null : Number(x.hours) })),
    entries: (d.entries ?? []).map((e) => ({ ...e, amount: Number(e.amount) })),
    current_account: (d.current_account ?? []).map((e) => ({ ...e, amount: Number(e.amount) })),
  };
};

/** Admin: saldo-gegevens van één chauffeur (server controleert admin). */
export const driverBalanceQuery = (driverId: string | null) =>
  queryOptions({
    queryKey: ["driver-balance", driverId],
    refetchInterval: 2 * 60_000,
    enabled: !!driverId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_driver_balance", { p_driver_id: driverId ?? "" });
      if (error) throw error;
      return normalize(data);
    },
  });

export const useDriverBalance = (driverId: string | null) => useQuery(driverBalanceQuery(driverId));

/** Chauffeur: enkel zijn eigen gegevens. */
export const useMyBalance = () =>
  useQuery({
    queryKey: ["my-balance"],
    refetchInterval: 2 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_my_balance");
      if (error) throw error;
      return normalize(data);
    },
  });
