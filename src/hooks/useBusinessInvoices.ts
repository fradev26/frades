import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function useBusinessInvoices() {
  const { user } = useAuth();

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["business-invoices", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, invoice_items(*)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data ?? [];
    },
  });

  // Current month totals from rides with invoice payment
  const { data: currentMonthData } = useQuery({
    queryKey: ["business-current-month", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

      const { data, error } = await supabase
        .from("rides")
        .select("price, ride_type, corporate_discount_applied")
        .eq("customer_id", user!.id)
        .eq("payment_method", "invoice")
        .gte("pickup_time", startOfMonth)
        .lte("pickup_time", endOfMonth)
        .in("status", ["pending", "accepted", "in_progress", "completed"]);

      if (error) throw error;

      const total = (data ?? []).reduce((sum, r) => sum + (r.price || 0), 0);
      const totalDiscount = (data ?? []).reduce((sum, r) => sum + (r.corporate_discount_applied || 0), 0);
      const byType = {
        standard: (data ?? []).filter(r => r.ride_type === "standard").length,
        airport: (data ?? []).filter(r => r.ride_type === "airport").length,
        executive_half: (data ?? []).filter(r => r.ride_type === "executive_half").length,
        executive_full: (data ?? []).filter(r => r.ride_type === "executive_full").length,
      };

      return { total, totalDiscount, byType, count: data?.length ?? 0 };
    },
  });

  return {
    invoices,
    isLoading,
    currentMonth: currentMonthData ?? { total: 0, totalDiscount: 0, byType: { standard: 0, airport: 0, executive_half: 0, executive_full: 0 }, count: 0 },
  };
}
