import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfDay, subDays, format } from "date-fns";

interface DailyRevenue {
  date: string;
  revenue: number;
}

export const useRevenueTrend = (days: number = 30) => {
  return useQuery({
    queryKey: ["revenue-trend", days],
    queryFn: async (): Promise<DailyRevenue[]> => {
      const startDate = subDays(new Date(), days);
      
      const { data, error } = await supabase
        .from("rides")
        .select("completed_at, price")
        .eq("status", "completed")
        .gte("completed_at", startDate.toISOString())
        .order("completed_at", { ascending: true });

      if (error) throw error;

      // Group by date
      const revenueByDate: Record<string, number> = {};
      
      // Initialize all dates with 0
      for (let i = 0; i < days; i++) {
        const date = format(subDays(new Date(), days - 1 - i), "dd/MM");
        revenueByDate[date] = 0;
      }

      // Sum revenues per date
      (data || []).forEach((ride) => {
        if (ride.completed_at && ride.price) {
          const date = format(new Date(ride.completed_at), "dd/MM");
          revenueByDate[date] = (revenueByDate[date] || 0) + ride.price;
        }
      });

      return Object.entries(revenueByDate).map(([date, revenue]) => ({
        date,
        revenue,
      }));
    },
    refetchInterval: 60000, // Refresh every minute
  });
};
