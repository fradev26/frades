import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface CustomerDiscount {
  id: string;
  customer_id: string;
  discount_type: "percentage" | "fixed_amount";
  discount_value: number;
  reason: string | null;
  valid_from: string;
  valid_until: string | null;
  max_uses: number | null;
  times_used: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  customer_name?: string | null;
  customer_email?: string | null;
}

export function useCustomerDiscounts() {
  return useQuery({
    queryKey: ["customer-discounts"],
    queryFn: async () => {
      // Fetch discounts - we cast since the table is new and not yet in generated types
      const { data, error } = await (supabase as any)
        .from("customer_discounts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch profile names for all customer_ids
      const customerIds = [...new Set((data || []).map((d: any) => d.customer_id))] as string[];
      if (customerIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", customerIds);

      const profileMap = new Map(
        (profiles || []).map((p) => [p.id, { name: p.full_name, email: p.email }])
      );

      return (data || []).map((d: any) => ({
        ...d,
        customer_name: profileMap.get(d.customer_id)?.name,
        customer_email: profileMap.get(d.customer_id)?.email,
      })) as CustomerDiscount[];
    },
  });
}

export function useCreateDiscount() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (discount: {
      customer_id: string;
      discount_type: "percentage" | "fixed_amount";
      discount_value: number;
      reason?: string;
      valid_until?: string | null;
      max_uses?: number | null;
      created_by?: string;
    }) => {
      const { error } = await (supabase as any)
        .from("customer_discounts")
        .insert(discount);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-discounts"] });
      toast({ title: "Korting aangemaakt" });
    },
    onError: (err: any) => {
      toast({ title: "Fout", description: err.message, variant: "destructive" });
    },
  });
}

export function useToggleDiscount() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await (supabase as any)
        .from("customer_discounts")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-discounts"] });
      toast({ title: "Status bijgewerkt" });
    },
  });
}

export function useDeleteDiscount() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("customer_discounts")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-discounts"] });
      toast({ title: "Korting verwijderd" });
    },
  });
}
