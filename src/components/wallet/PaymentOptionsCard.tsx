import { Banknote, Building2, Check, X, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PaymentOptionsCardProps {
  canPayCash: boolean;
  completedRidesCount: number;
  isBusinessAccount: boolean;
  invoicePreference: "per_ride" | "monthly" | null;
  isLoading?: boolean;
  onRefresh?: () => void;
}

const PaymentOptionsCard = ({
  canPayCash,
  completedRidesCount,
  isBusinessAccount,
  invoicePreference,
  isLoading,
  onRefresh,
}: PaymentOptionsCardProps) => {
  const [isUpdating, setIsUpdating] = useState(false);

  const handleToggleInvoicePreference = async () => {
    if (!isBusinessAccount) return;
    
    setIsUpdating(true);
    
    const newPreference = invoicePreference === "monthly" ? "per_ride" : "monthly";
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("profiles")
        .update({ invoice_preference: newPreference })
        .eq("id", user.id);

      if (error) throw error;

      toast.success(
        newPreference === "monthly"
          ? "Facturatie ingesteld op maandelijks"
          : "Facturatie ingesteld op per rit"
      );
      onRefresh?.();
    } catch (error) {
      console.error("Error updating invoice preference:", error);
      toast.error("Kon instelling niet wijzigen");
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Betaalopties</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            <span className="text-muted-foreground">Laden...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Betaalopties</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Cash Payment Option */}
        <div className="flex items-start gap-3 p-3 border rounded-lg">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            canPayCash ? "bg-green-100" : "bg-muted"
          }`}>
            <Banknote className={`w-5 h-5 ${canPayCash ? "text-green-600" : "text-muted-foreground"}`} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="font-medium">Cash betaling</p>
              {canPayCash ? (
                <Badge variant="secondary" className="bg-green-100 text-green-700 gap-1">
                  <Check className="w-3 h-3" />
                  Beschikbaar
                </Badge>
              ) : (
                <Badge variant="secondary" className="gap-1">
                  <X className="w-3 h-3" />
                  Nog niet beschikbaar
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {canPayCash
                ? "Je kunt contant betalen aan de chauffeur."
                : `Beschikbaar na je eerste voltooide rit. (${completedRidesCount}/1 ritten)`}
            </p>
          </div>
        </div>

        {/* Business Invoice Option */}
        {isBusinessAccount && (
          <div className="flex items-start gap-3 p-3 border rounded-lg">
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-100">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-medium">Zakelijke facturatie</p>
                <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                  Zakelijk
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Huidige instelling:{" "}
                <span className="font-medium">
                  {invoicePreference === "monthly" ? "Maandelijkse factuur" : "Factuur per rit"}
                </span>
              </p>
              <Button
                variant="link"
                size="sm"
                className="px-0 h-auto mt-1"
                onClick={handleToggleInvoicePreference}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                ) : null}
                Wijzig naar {invoicePreference === "monthly" ? "per rit" : "maandelijks"} →
              </Button>
            </div>
          </div>
        )}

        {!isBusinessAccount && (
          <div className="flex items-start gap-3 p-3 border rounded-lg border-dashed">
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-muted">
              <Building2 className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-muted-foreground">Zakelijke facturatie</p>
              <p className="text-sm text-muted-foreground mt-1">
                Neem contact op om een zakelijk account aan te vragen.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PaymentOptionsCard;
