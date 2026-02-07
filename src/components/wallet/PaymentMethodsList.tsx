import { CreditCard, Plus, Trash2, Check, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AddPaymentMethodDialog from "./AddPaymentMethodDialog";
interface PaymentMethod {
  id: string;
  card_brand: string;
  card_last4: string;
  card_exp_month: number;
  card_exp_year: number;
  is_default: boolean;
}

interface PaymentMethodsListProps {
  paymentMethods: PaymentMethod[];
  isLoading?: boolean;
  onRefresh?: () => void;
}

const brandIcons: Record<string, string> = {
  visa: "💳",
  mastercard: "💳",
  amex: "💳",
  discover: "💳",
  default: "💳",
};

const brandNames: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
};

const PaymentMethodsList = ({ paymentMethods, isLoading, onRefresh }: PaymentMethodsListProps) => {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    
    try {
      const { error } = await supabase
        .from("payment_methods")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast.success("Betaalmethode verwijderd");
      onRefresh?.();
    } catch (error) {
      console.error("Error deleting payment method:", error);
      toast.error("Kon betaalmethode niet verwijderen");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Betaalmethoden
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center gap-2 py-4">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            <span className="text-muted-foreground">Laden...</span>
          </div>
        ) : paymentMethods.length === 0 ? (
          <p className="text-muted-foreground py-2">
            Nog geen betaalmethoden toegevoegd.
          </p>
        ) : (
          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <div
                key={method.id}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">
                    {brandIcons[method.card_brand.toLowerCase()] || brandIcons.default}
                  </span>
                  <div>
                    <p className="font-medium">
                      {brandNames[method.card_brand.toLowerCase()] || method.card_brand} •••• {method.card_last4}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Vervalt {method.card_exp_month.toString().padStart(2, "0")}/{method.card_exp_year}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {method.is_default && (
                    <Badge variant="secondary" className="gap-1">
                      <Check className="w-3 h-3" />
                      Standaard
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(method.id)}
                    disabled={deletingId === method.id}
                  >
                    {deletingId === method.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4 text-destructive" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <Button 
          variant="outline" 
          className="mt-4 gap-2" 
          onClick={() => setIsAddDialogOpen(true)}
        >
          <Plus className="w-4 h-4" />
          Betaalmethode toevoegen
        </Button>
      </CardContent>

      <AddPaymentMethodDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={() => onRefresh?.()}
      />
    </Card>
  );
};

export default PaymentMethodsList;
