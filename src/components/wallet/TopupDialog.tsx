import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState } from "react";
import { Loader2, CreditCard } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface TopupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialAmount?: number | null;
  onSuccess?: () => void;
}

const TopupDialog = ({ open, onOpenChange, initialAmount, onSuccess }: TopupDialogProps) => {
  const [amount, setAmount] = useState<string>(initialAmount?.toString() || "");
  const [isLoading, setIsLoading] = useState(false);
  useUpdateBlocker("wallet-topup", open || isLoading);

  const handleAmountChange = (value: string) => {
    // Only allow numbers and one decimal point
    const sanitized = value.replace(/[^0-9.,]/g, "").replace(",", ".");
    setAmount(sanitized);
  };

  const handleTopup = async () => {
    const numAmount = parseFloat(amount);
    
    if (isNaN(numAmount) || numAmount < 5) {
      toast.error("Minimum bedrag is €5");
      return;
    }
    
    if (numAmount > 500) {
      toast.error("Maximum bedrag is €500");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("create-checkout-session", {
        body: { amount: numAmount },
      });

      if (error) throw error;

      if (data?.url) {
        // Redirect to Stripe Checkout
        window.location.href = data.url;
      }
    } catch (error) {
      console.error("Topup error:", error);
      toast.error("Er is iets misgegaan. Probeer het opnieuw.");
    } finally {
      setIsLoading(false);
    }
  };

  // Reset amount when dialog opens with initial amount
  const handleOpenChange = (open: boolean) => {
    if (open && initialAmount) {
      setAmount(initialAmount.toString());
    } else if (!open) {
      setAmount("");
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Tegoed opladen
          </DialogTitle>
          <DialogDescription>
            Voeg saldo toe aan je wallet om ritten mee te betalen.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Bedrag</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                €
              </span>
              <Input
                id="amount"
                type="text"
                inputMode="decimal"
                placeholder="25.00"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="pl-8"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Min. €5 - Max. €500
            </p>
          </div>

          <div className="flex gap-2">
            {[25, 50, 100].map((preset) => (
              <Button
                key={preset}
                type="button"
                variant={amount === preset.toString() ? "default" : "outline"}
                size="sm"
                onClick={() => setAmount(preset.toString())}
                className="flex-1"
              >
                €{preset}
              </Button>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuleren
          </Button>
          <Button
            variant="taxi"
            onClick={handleTopup}
            disabled={isLoading || !amount || parseFloat(amount) < 5}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Bezig...
              </>
            ) : (
              `Betalen met Stripe`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TopupDialog;
