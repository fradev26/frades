import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WalletBalanceCard from "@/components/wallet/WalletBalanceCard";
import PaymentMethodsList from "@/components/wallet/PaymentMethodsList";
import TransactionHistory from "@/components/wallet/TransactionHistory";
import PaymentOptionsCard from "@/components/wallet/PaymentOptionsCard";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface WalletBalance {
  balance: number;
}

interface Transaction {
  id: string;
  type: "topup" | "payment" | "refund";
  amount: number;
  description: string | null;
  created_at: string;
}

interface PaymentMethod {
  id: string;
  card_brand: string;
  card_last4: string;
  card_exp_month: number;
  card_exp_year: number;
  is_default: boolean;
}

interface Profile {
  can_pay_cash: boolean;
  completed_rides_count: number;
  is_business_account: boolean;
  invoice_preference: "per_ride" | "monthly" | null;
}

const Wallet = () => {
  const { user } = useAuth();
  const { t } = useTranslation('portal');
  const [searchParams] = useSearchParams();
  
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [isLoadingPaymentMethods, setIsLoadingPaymentMethods] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  // Handle topup result from URL params
  useEffect(() => {
    const topupResult = searchParams.get("topup");
    if (topupResult === "success") {
      toast.success(t('topupSuccess'));
      // Clean up URL
      window.history.replaceState({}, "", window.location.pathname);
      // Refresh data
      fetchBalance();
      fetchTransactions();
    } else if (topupResult === "cancelled") {
      toast.info(t('topupCancelled'));
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [searchParams, t]);

  const fetchBalance = async () => {
    if (!user) return;
    
    setIsLoadingBalance(true);
    try {
      const { data, error } = await supabase
        .from("wallet_balances")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      setBalance(data?.balance || 0);
    } catch (error) {
      console.error("Error fetching balance:", error);
    } finally {
      setIsLoadingBalance(false);
    }
  };

  const fetchTransactions = async () => {
    if (!user) return;
    
    setIsLoadingTransactions(true);
    try {
      const { data, error } = await supabase
        .from("wallet_transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setTransactions((data || []) as Transaction[]);
    } catch (error) {
      console.error("Error fetching transactions:", error);
    } finally {
      setIsLoadingTransactions(false);
    }
  };

  const fetchPaymentMethods = async () => {
    if (!user) return;
    
    setIsLoadingPaymentMethods(true);
    try {
      const { data, error } = await supabase
        .from("payment_methods")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false });

      if (error) throw error;
      setPaymentMethods((data || []) as PaymentMethod[]);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
    } finally {
      setIsLoadingPaymentMethods(false);
    }
  };

  const fetchProfile = async () => {
    if (!user) return;
    
    setIsLoadingProfile(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("can_pay_cash, completed_rides_count, is_business_account, invoice_preference")
        .eq("id", user.id)
        .single();

      if (error) throw error;
      setProfile(data as Profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchBalance();
      fetchTransactions();
      fetchPaymentMethods();
      fetchProfile();
    }
  }, [user]);

  const handleRefresh = () => {
    fetchBalance();
    fetchTransactions();
    fetchPaymentMethods();
    fetchProfile();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1 pt-24 pb-24">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">{t('wallet')}</h1>
            <p className="text-muted-foreground mt-1">
              {t('walletDesc')}
            </p>
          </div>
          
          <div className="space-y-6">
            {/* Balance Card */}
            <WalletBalanceCard
              balance={balance}
              isLoading={isLoadingBalance}
              onTopupSuccess={handleRefresh}
            />
            
            {/* Payment Methods */}
            <PaymentMethodsList
              paymentMethods={paymentMethods}
              isLoading={isLoadingPaymentMethods}
              onRefresh={handleRefresh}
            />
            
            {/* Payment Options (Cash, Invoice) */}
            <PaymentOptionsCard
              canPayCash={profile?.can_pay_cash || false}
              completedRidesCount={profile?.completed_rides_count || 0}
              isBusinessAccount={profile?.is_business_account || false}
              invoicePreference={profile?.invoice_preference || null}
              isLoading={isLoadingProfile}
              onRefresh={handleRefresh}
            />
            
            {/* Transaction History */}
            <TransactionHistory
              transactions={transactions}
              isLoading={isLoadingTransactions}
            />
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Wallet;
