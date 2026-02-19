import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";

type InvoicePreference = "weekly" | "monthly" | "per_ride";

export function useBusinessInvoices() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch profile to get invoice_preference
  const { data: profile } = useQuery({
    queryKey: ["business-profile-preference", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("invoice_preference")
        .eq("id", user!.id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const preference: InvoicePreference = (profile?.invoice_preference as InvoicePreference) || "monthly";

  // Calculate period based on preference
  const now = new Date();
  let periodStart: Date;
  let periodEnd: Date;

  if (preference === "weekly") {
    periodStart = startOfWeek(now, { weekStartsOn: 1 });
    periodEnd = endOfWeek(now, { weekStartsOn: 1 });
  } else {
    periodStart = startOfMonth(now);
    periodEnd = endOfMonth(now);
  }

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

  // Current period totals from rides with invoice payment
  const { data: currentPeriodData } = useQuery({
    queryKey: ["business-current-period", user?.id, preference],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rides")
        .select("price, ride_type, corporate_discount_applied")
        .eq("customer_id", user!.id)
        .eq("payment_method", "invoice")
        .gte("pickup_time", periodStart.toISOString())
        .lte("pickup_time", periodEnd.toISOString())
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

  // Mutation to update invoice preference
  const updatePreference = useMutation({
    mutationFn: async (newPreference: InvoicePreference) => {
      const { error } = await supabase
        .from("profiles")
        .update({ invoice_preference: newPreference })
        .eq("id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-profile-preference"] });
      queryClient.invalidateQueries({ queryKey: ["business-current-period"] });
    },
    onError: () => {
      toast({ title: "Fout bij opslaan", variant: "destructive" });
    },
  });

  return {
    invoices,
    isLoading,
    preference,
    periodStart,
    periodEnd,
    updatePreference,
    currentPeriod: currentPeriodData ?? { total: 0, totalDiscount: 0, byType: { standard: 0, airport: 0, executive_half: 0, executive_full: 0 }, count: 0 },
  };
}
