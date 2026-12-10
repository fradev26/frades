import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { getOperationalDayStart } from "@/lib/operationalTime";

interface DailyRevenue {
  date: string;
  revenue: number;
}

export const useRevenueTrend = (days: number = 30) => {
  return useQuery({
    queryKey: ["revenue-trend", days],
    queryFn: async (): Promise<DailyRevenue[]> => {
      const now = new Date();
      const todayOpStart = getOperationalDayStart(now);
      const startDate = new Date(todayOpStart.getTime() - (days - 1) * 86400000);

      const { data, error } = await supabase
        .from("rides")
        .select("completed_at, price")
        .eq("status", "completed")
        .gte("completed_at", startDate.toISOString())
        .order("completed_at", { ascending: true });

      if (error) throw error;

      // Initialize all operational dates with 0
      const revenueByDate: Record<string, number> = {};
      const order: string[] = [];
      for (let i = 0; i < days; i++) {
        const opStart = new Date(todayOpStart.getTime() - (days - 1 - i) * 86400000);
        const key = format(opStart, "dd/MM");
        revenueByDate[key] = 0;
        order.push(key);
      }

      // Bucket each ride into its operational day
      (data || []).forEach((ride) => {
        if (ride.completed_at && ride.price) {
          const op = getOperationalDayStart(new Date(ride.completed_at));
          const key = format(op, "dd/MM");
          if (key in revenueByDate) {
            revenueByDate[key] += ride.price;
          }
        }
      });

      return order.map((date) => ({ date, revenue: revenueByDate[date] }));
    },
    refetchInterval: 5 * 60_000,
  });
};
