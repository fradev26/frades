import { Wallet, Plus, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import TopupDialog from "./TopupDialog";

interface WalletBalanceCardProps {
  balance: number;
  isLoading?: boolean;
  onTopupSuccess?: () => void;
}

const WalletBalanceCard = ({ balance, isLoading, onTopupSuccess }: WalletBalanceCardProps) => {
  const [showTopupDialog, setShowTopupDialog] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);

  const quickTopupAmounts = [25, 50, 100];

  const handleQuickTopup = (amount: number) => {
    setSelectedAmount(amount);
    setShowTopupDialog(true);
  };

  const handleCustomTopup = () => {
    setSelectedAmount(null);
    setShowTopupDialog(true);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5" />
            Saldo
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center gap-2 mb-4">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              <span className="text-muted-foreground">Laden...</span>
            </div>
          ) : (
            <div className="text-4xl font-bold text-foreground mb-4">
              €{balance.toFixed(2).replace(".", ",")}
            </div>
          )}
          
          <div className="flex flex-wrap gap-2">
            {quickTopupAmounts.map((amount) => (
              <Button
                key={amount}
                variant="outline"
                size="sm"
                onClick={() => handleQuickTopup(amount)}
                className="gap-1"
              >
                <Plus className="w-3 h-3" />
                €{amount}
              </Button>
            ))}
            <Button
              variant="taxi"
              size="sm"
              onClick={handleCustomTopup}
              className="gap-1"
            >
              <Plus className="w-4 h-4" />
              Ander bedrag
            </Button>
          </div>
        </CardContent>
      </Card>

      <TopupDialog
        open={showTopupDialog}
        onOpenChange={setShowTopupDialog}
        initialAmount={selectedAmount}
        onSuccess={onTopupSuccess}
      />
    </>
  );
};

export default WalletBalanceCard;
