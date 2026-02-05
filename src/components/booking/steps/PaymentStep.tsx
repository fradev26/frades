import { useEffect, useState } from "react";
import { Mail, Phone, Check, Wallet, CreditCard, Banknote, FileText, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useBooking, PaymentMethodType } from "../BookingContext";
import { cn, normalizePhoneNumber } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface PaymentOption {
  id: PaymentMethodType;
  name: string;
  description: string;
  icon: React.ReactNode;
  enabled: boolean;
  badge?: string;
}

interface WalletBalance {
  balance: number;
}

interface Profile {
  can_pay_cash: boolean;
  completed_rides_count: number;
  is_business_account: boolean;
  invoice_preference: "per_ride" | "monthly" | null;
}

interface SavedCard {
  id: string;
  card_brand: string;
  card_last4: string;
  card_exp_month: number;
  card_exp_year: number;
  is_default: boolean;
  stripe_payment_method_id: string;
}

const PaymentStep = () => {
  const { user } = useAuth();
  const {
    customerEmail,
    setCustomerEmail,
    customerPhone,
    setCustomerPhone,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
    walletAmountToUse,
    setWalletAmountToUse,
    savedCardId,
    setSavedCardId,
    calculatedPrice,
  } = useBooking();

  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savedCards, setSavedCards] = useState<SavedCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      try {
        // Fetch wallet balance
        const { data: balanceData } = await supabase
          .from("wallet_balances")
          .select("balance")
          .eq("user_id", user.id)
          .maybeSingle();
        
        setWalletBalance(balanceData?.balance || 0);

        // Fetch profile
        const { data: profileData } = await supabase
          .from("profiles")
          .select("can_pay_cash, completed_rides_count, is_business_account, invoice_preference, email, phone")
          .eq("id", user.id)
          .single();
        
        setProfile(profileData as Profile);
        
        // Pre-fill contact info if available
        if (profileData?.email && !customerEmail) {
          setCustomerEmail(profileData.email);
        }
        if (profileData?.phone && !customerPhone) {
          setCustomerPhone(profileData.phone);
        }

        // Fetch saved cards
        const { data: cardsData } = await supabase
          .from("payment_methods")
          .select("*")
          .eq("user_id", user.id)
          .order("is_default", { ascending: false });
        
        setSavedCards((cardsData || []) as SavedCard[]);

      } catch (error) {
        console.error("Error fetching payment data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const price = calculatedPrice || 0;
  const canCoverWithWallet = walletBalance >= price;

  const paymentOptions: PaymentOption[] = [
    {
      id: "wallet",
      name: "Wallet Saldo",
      description: walletBalance > 0 
        ? `Beschikbaar: €${walletBalance.toFixed(2).replace(".", ",")}`
        : "Geen saldo beschikbaar",
      icon: <Wallet className="w-5 h-5" />,
      enabled: walletBalance > 0,
    },
    {
      id: "stripe",
      name: "Betalen met kaart",
      description: savedCards.length > 0 
        ? `${savedCards.length} opgeslagen kaart${savedCards.length > 1 ? "en" : ""}`
        : "Visa, Mastercard, iDEAL",
      icon: <CreditCard className="w-5 h-5" />,
      enabled: true,
    },
    {
      id: "cash",
      name: "Contant betalen",
      description: (profile?.can_pay_cash || (profile?.completed_rides_count || 0) >= 1)
        ? "Betaal aan de chauffeur"
        : `Beschikbaar na 1 voltooide rit (${profile?.completed_rides_count || 0}/1)`,
      icon: <Banknote className="w-5 h-5" />,
      enabled: profile?.can_pay_cash || (profile?.completed_rides_count || 0) >= 1,
    },
    {
      id: "invoice",
      name: "Op factuur",
      description: profile?.is_business_account
        ? profile.invoice_preference === "monthly"
          ? "Toevoegen aan maandelijkse factuur"
          : "Factuur per rit"
        : "Alleen voor zakelijke klanten",
      icon: <FileText className="w-5 h-5" />,
      enabled: profile?.is_business_account || false,
      badge: profile?.is_business_account ? "Zakelijk" : undefined,
    },
  ];

  const handleWalletAmountChange = (value: string) => {
    const numValue = parseFloat(value.replace(",", ".")) || 0;
    const maxAmount = Math.min(walletBalance, price);
    setWalletAmountToUse(Math.min(Math.max(0, numValue), maxAmount));
  };

  const handleUseAllWallet = () => {
    setWalletAmountToUse(Math.min(walletBalance, price));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Betaling</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Vul je contactgegevens in en kies een betaalmethode
        </p>
      </div>

      {/* Price Summary */}
      {calculatedPrice && (
        <div className="bg-secondary rounded-lg p-4 text-center">
          <p className="text-sm text-muted-foreground">Totaalbedrag</p>
          <p className="text-3xl font-bold text-foreground mt-1">€{calculatedPrice.toFixed(2).replace(".", ",")}</p>
        </div>
      )}

      {/* Contact Information */}
      <div className="space-y-4">
        <h3 className="font-medium text-foreground">Contactgegevens</h3>
        
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Mail className="w-4 h-4" />
            E-mail
          </Label>
          <Input
            type="email"
            placeholder="jouw@email.nl"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Phone className="w-4 h-4" />
            Telefoonnummer
          </Label>
          <Input
            type="tel"
            placeholder="+32 470 12 34 56"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            onBlur={(e) => setCustomerPhone(normalizePhoneNumber(e.target.value))}
          />
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="space-y-4">
        <h3 className="font-medium text-foreground">Betaalmethode</h3>
        
        <div className="grid gap-3">
          {paymentOptions.map((option) => {
            const isSelected = selectedPaymentMethod === option.id;
            
            return (
              <div
                key={option.id}
                className={cn(
                  "p-4 border rounded-lg transition-all duration-200",
                  option.enabled 
                    ? "cursor-pointer hover:border-muted-foreground/50" 
                    : "opacity-50 cursor-not-allowed",
                  isSelected
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border"
                )}
                onClick={() => option.enabled && setSelectedPaymentMethod(option.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center",
                      isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}>
                      {option.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground">{option.name}</p>
                        {option.badge && (
                          <span className="text-xs px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
                            {option.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                  
                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                </div>

                {/* Wallet amount selector */}
                {isSelected && option.id === "wallet" && (
                  <div className="mt-4 pt-4 border-t">
                    <Label className="text-sm">Te gebruiken bedrag</Label>
                    <div className="flex gap-2 mt-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={walletAmountToUse.toFixed(2).replace(".", ",")}
                          onChange={(e) => handleWalletAmountChange(e.target.value)}
                          className="pl-8"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleUseAllWallet}
                      >
                        Alles gebruiken
                      </Button>
                    </div>
                    {!canCoverWithWallet && walletAmountToUse > 0 && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Resterend €{(price - walletAmountToUse).toFixed(2).replace(".", ",")} wordt via Stripe afgerekend
                      </p>
                    )}
                  </div>
                )}

                {/* Saved cards selector */}
                {isSelected && option.id === "stripe" && savedCards.length > 0 && (
                  <div className="mt-4 pt-4 border-t space-y-2">
                    {savedCards.map((card) => (
                      <div
                        key={card.id}
                        className={cn(
                          "flex items-center gap-3 p-2 rounded-lg cursor-pointer",
                          savedCardId === card.id ? "bg-secondary" : "hover:bg-muted"
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSavedCardId(savedCardId === card.id ? null : card.id);
                        }}
                      >
                        <input
                          type="radio"
                          checked={savedCardId === card.id}
                          onChange={() => {}}
                          className="w-4 h-4"
                        />
                        <span className="text-sm">
                          {card.card_brand} •••• {card.card_last4}
                        </span>
                        {card.is_default && (
                          <span className="text-xs text-muted-foreground">(standaard)</span>
                        )}
                      </div>
                    ))}
                    <div
                      className={cn(
                        "flex items-center gap-3 p-2 rounded-lg cursor-pointer",
                        savedCardId === null ? "bg-secondary" : "hover:bg-muted"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSavedCardId(null);
                      }}
                    >
                      <input
                        type="radio"
                        checked={savedCardId === null}
                        onChange={() => {}}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Nieuwe kaart toevoegen</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Secure payment notice */}
      <div className="text-center text-sm text-muted-foreground mt-6">
        <p>🔒 Veilige betaling via Stripe</p>
      </div>
    </div>
  );
};

export default PaymentStep;
