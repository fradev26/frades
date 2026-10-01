import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState } from "react";
import { Elements, CardElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { CreditCard, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { stripePromise } from "@/lib/stripe";

interface AddPaymentMethodFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

const AddPaymentMethodForm = ({ onSuccess, onCancel }: AddPaymentMethodFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isLoading, setIsLoading] = useState(false);
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      toast.error("Stripe is niet geladen. Probeer de pagina te vernieuwen.");
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      toast.error("Kaartinvoer niet gevonden");
      return;
    }

    setIsLoading(true);

    try {
      // Create payment method with Stripe
      const { error: stripeError, paymentMethod } = await stripe.createPaymentMethod({
        type: "card",
        card: cardElement,
      });

      if (stripeError) {
        throw new Error(stripeError.message);
      }

      if (!paymentMethod) {
        throw new Error("Geen betaalmethode aangemaakt");
      }

      // Save to backend
      const { data, error } = await supabase.functions.invoke("save-payment-method", {
        body: {
          payment_method_id: paymentMethod.id,
          set_as_default: setAsDefault,
        },
      });

      if (error) {
        throw new Error(error.message || "Fout bij opslaan betaalmethode");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      toast.success("Betaalmethode toegevoegd!");
      onSuccess();
    } catch (error) {
      console.error("Error adding payment method:", error);
      toast.error(error instanceof Error ? error.message : "Kon betaalmethode niet toevoegen");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="card-element">Kaartgegevens</Label>
        <div className="p-4 border rounded-lg bg-background">
          <CardElement
            id="card-element"
            options={{
              style: {
                base: {
                  fontSize: "16px",
                  color: "hsl(var(--foreground))",
                  "::placeholder": {
                    color: "hsl(var(--muted-foreground))",
                  },
                },
                invalid: {
                  color: "hsl(var(--destructive))",
                },
              },
            }}
            onChange={(e) => setCardComplete(e.complete)}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Veilig verwerkt door Stripe. We slaan geen kaartgegevens op.
        </p>
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="set-default"
          checked={setAsDefault}
          onCheckedChange={(checked) => setSetAsDefault(checked === true)}
        />
        <Label htmlFor="set-default" className="text-sm cursor-pointer">
          Instellen als standaard betaalmethode
        </Label>
      </div>

      <div className="flex gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
          className="flex-1"
        >
          Annuleren
        </Button>
        <Button
          type="submit"
          disabled={!stripe || !cardComplete || isLoading}
          className="flex-1"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Toevoegen...
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4 mr-2" />
              Toevoegen
            </>
          )}
        </Button>
      </div>
    </form>
  );
};

interface AddPaymentMethodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const AddPaymentMethodDialog = ({ open, onOpenChange, onSuccess }: AddPaymentMethodDialogProps) => {
  useUpdateBlocker("add-payment-method", open);
  const handleSuccess = () => {
    onSuccess();
    onOpenChange(false);
  };

  if (!stripePromise) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configuratiefout</DialogTitle>
            <DialogDescription>
              Stripe is niet geconfigureerd. Neem contact op met de beheerder.
            </DialogDescription>
          </DialogHeader>
          <Button onClick={() => onOpenChange(false)}>Sluiten</Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Betaalmethode toevoegen
          </DialogTitle>
          <DialogDescription>
            Voeg een creditcard of debitcard toe voor toekomstige betalingen.
          </DialogDescription>
        </DialogHeader>

        <Elements stripe={stripePromise}>
          <AddPaymentMethodForm
            onSuccess={handleSuccess}
            onCancel={() => onOpenChange(false)}
          />
        </Elements>
      </DialogContent>
    </Dialog>
  );
};

export default AddPaymentMethodDialog;
