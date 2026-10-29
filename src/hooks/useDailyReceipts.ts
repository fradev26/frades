import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { getOperationalDateString, getOperationalMonthStart, getOperationalMonthEnd } from "@/lib/operationalTime";
import { getMaxDriversForDate } from "@/lib/receiptUtils";

export interface DailyReceipt {
  id: string;
  driver_id: string;
  date: string;
  amount: number;
  hours_worked: number | null;
  odometer_start?: number | null;
  odometer_end?: number | null;
  vehicle_id?: string | null;
  km_driven?: number | null;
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
  const startDate = getOperationalDateString(getOperationalMonthStart(month));
  const endDate = getOperationalDateString(getOperationalMonthEnd(month));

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

/** Returns dynamic max drivers for a given date (2 before April 2025, 3 after) */
export { getMaxDriversForDate };
