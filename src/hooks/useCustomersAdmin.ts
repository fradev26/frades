import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "sonner";

export type Profile = Tables<"profiles">;
export type ProfileUpdate = TablesUpdate<"profiles">;
export type CustomerPreferences = Tables<"customer_preferences">;

export interface CustomerWithStats extends Profile {
  rideCount: number;
  totalSpent: number;
  walletBalance: number;
  preferences?: CustomerPreferences | null;
}

export interface CustomerFilter {
  search?: string;
  isBusinessAccount?: boolean;
  hasRecentRide?: boolean;
}

export const useCustomersAdmin = (filters?: CustomerFilter) => {
  return useQuery({
    queryKey: ["customers-admin", filters],
    queryFn: async (): Promise<CustomerWithStats[]> => {
      // Get all user IDs that have admin or driver roles (to exclude)
      const { data: excludedRoles, error: excludedError } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["admin", "driver"]);

      if (excludedError) throw excludedError;

      const excludedIds = excludedRoles?.map(r => r.user_id) || [];

      // Get all profiles with customer role
      const { data: customerRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "customer");

      if (rolesError) throw rolesError;

      // Filter out users who also have admin or driver roles
      const pureCustomerIds = customerRoles
        ?.map(r => r.user_id)
        .filter(id => !excludedIds.includes(id)) || [];
      
      if (pureCustomerIds.length === 0) return [];

      // Get profiles
      let profilesQuery = supabase
        .from("profiles")
        .select("*")
        .in("id", pureCustomerIds)
        .order("created_at", { ascending: false });

      if (filters?.search) {
        profilesQuery = profilesQuery.or(
          `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,phone.ilike.%${filters.search}%`
        );
      }
      if (filters?.isBusinessAccount !== undefined) {
        profilesQuery = profilesQuery.eq("is_business_account", filters.isBusinessAccount);
      }

      const { data: profiles, error: profilesError } = await profilesQuery;
      if (profilesError) throw profilesError;

      // Get ride stats for each customer
      const { data: rideStats, error: rideStatsError } = await supabase
        .from("rides")
        .select("customer_id, price, status")
        .in("customer_id", pureCustomerIds);

      if (rideStatsError) throw rideStatsError;

      // Get wallet balances
      const { data: walletBalances, error: walletError } = await supabase
        .from("wallet_balances")
        .select("user_id, balance")
        .in("user_id", pureCustomerIds);

      if (walletError) throw walletError;

      // Create lookup maps
      const rideStatsMap = new Map<string, { count: number; total: number }>();
      (rideStats || []).forEach(ride => {
        if (ride.customer_id) {
          const existing = rideStatsMap.get(ride.customer_id) || { count: 0, total: 0 };
          existing.count++;
          if (ride.status === "completed") {
            existing.total += ride.price || 0;
          }
          rideStatsMap.set(ride.customer_id, existing);
        }
      });

      const walletMap = new Map<string, number>();
      (walletBalances || []).forEach(w => {
        walletMap.set(w.user_id, w.balance || 0);
      });

      // Combine data
      return (profiles || []).map(profile => ({
        ...profile,
        rideCount: rideStatsMap.get(profile.id)?.count || 0,
        totalSpent: rideStatsMap.get(profile.id)?.total || 0,
        walletBalance: walletMap.get(profile.id) || 0,
      }));
    },
  });
};

export const useCustomerWithPreferences = (customerId: string | null) => {
  return useQuery({
    queryKey: ["customer-preferences", customerId],
    queryFn: async () => {
      if (!customerId) return null;

      const [profileResult, preferencesResult, ridesResult, walletResult, transactionsResult] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", customerId).single(),
        supabase.from("customer_preferences").select("*").eq("user_id", customerId).maybeSingle(),
        supabase.from("rides").select("*").eq("customer_id", customerId).order("pickup_time", { ascending: false }).limit(10),
        supabase.from("wallet_balances").select("balance").eq("user_id", customerId).maybeSingle(),
        supabase.from("wallet_transactions").select("*").eq("user_id", customerId).order("created_at", { ascending: false }).limit(10),
      ]);

      if (profileResult.error) throw profileResult.error;

      return {
        profile: profileResult.data,
        preferences: preferencesResult.data,
        recentRides: ridesResult.data || [],
        walletBalance: walletResult.data?.balance || 0,
        recentTransactions: transactionsResult.data || [],
      };
    },
    enabled: !!customerId,
  });
};

export const useUpdateCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...profile }: ProfileUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("profiles")
        .update(profile)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers-admin"] });
      queryClient.invalidateQueries({ queryKey: ["customer-preferences"] });
      toast.success("Klant bijgewerkt");
    },
    onError: (error) => {
      console.error("Error updating customer:", error);
      toast.error("Fout bij bijwerken klant");
    },
  });
};

export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (customerId: string) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-customer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({ customerId }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to delete customer");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers-admin"] });
      toast.success("Klant verwijderd");
    },
    onError: (error) => {
      console.error("Error deleting customer:", error);
      toast.error(`Fout bij verwijderen: ${error.message}`);
    },
  });
};
