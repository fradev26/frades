import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, endOfMonth, format } from "date-fns";

export interface DailyReceipt {
  id: string;
  driver_id: string;
  date: string;
  amount: number;
  hours_worked: number | null;
  ride_count: number | null;
  screenshot_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  driver?: {
    id: string;
    profile: {
      full_name: string | null;
      email: string;
    } | null;
  };
}

export interface DailyReceiptSummary {
  date: string;
  totalAmount: number;
  receipts: DailyReceipt[];
  submittedCount: number;
}

export function useDailyReceipts(month: Date) {
  const startDate = format(startOfMonth(month), "yyyy-MM-dd");
  const endDate = format(endOfMonth(month), "yyyy-MM-dd");

  return useQuery({
    queryKey: ["daily-receipts", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("driver_daily_receipts")
        .select(`
          *,
          driver:drivers(
            id,
            profile:profiles(full_name, email)
          )
        `)
        .gte("date", startDate)
        .lte("date", endDate)
        .order("date", { ascending: false });

      if (error) throw error;
      return data as DailyReceipt[];
    },
  });
}

export function useDailyReceiptsSummary(month: Date) {
  const { data: receipts, isLoading, error } = useDailyReceipts(month);

  const summary: DailyReceiptSummary[] = [];

  if (receipts) {
    const groupedByDate = receipts.reduce((acc, receipt) => {
      if (!acc[receipt.date]) {
        acc[receipt.date] = [];
      }
      acc[receipt.date].push(receipt);
      return acc;
    }, {} as Record<string, DailyReceipt[]>);

    Object.entries(groupedByDate).forEach(([date, dateReceipts]) => {
      summary.push({
        date,
        totalAmount: dateReceipts.reduce((sum, r) => sum + r.amount, 0),
        receipts: dateReceipts,
        submittedCount: dateReceipts.length,
      });
    });

    summary.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  return {
    data: summary,
    receipts,
    isLoading,
    error,
  };
}

export function useTotalDrivers() {
  return useQuery({
    queryKey: ["total-drivers"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("drivers")
        .select("*", { count: "exact", head: true });

      if (error) throw error;
      return count || 0;
    },
  });
}
