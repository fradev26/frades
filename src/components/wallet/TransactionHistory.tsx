import { History, ArrowUpRight, ArrowDownRight, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { nl } from "date-fns/locale";

interface Transaction {
  id: string;
  type: "topup" | "payment" | "refund";
  amount: number;
  description: string | null;
  created_at: string;
}

interface TransactionHistoryProps {
  transactions: Transaction[];
  isLoading?: boolean;
}

const typeConfig = {
  topup: {
    label: "Opwaardering",
    icon: ArrowUpRight,
    className: "text-green-600",
    bgClassName: "bg-green-100",
  },
  payment: {
    label: "Betaling",
    icon: ArrowDownRight,
    className: "text-red-600",
    bgClassName: "bg-red-100",
  },
  refund: {
    label: "Terugbetaling",
    icon: ArrowUpRight,
    className: "text-green-600",
    bgClassName: "bg-green-100",
  },
};

const TransactionHistory = ({ transactions, isLoading }: TransactionHistoryProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="w-5 h-5" />
          Transactiegeschiedenis
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center gap-2 py-4">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            <span className="text-muted-foreground">Laden...</span>
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-muted-foreground py-2">
            Nog geen transacties.
          </p>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => {
              const config = typeConfig[transaction.type];
              const Icon = config.icon;
              const isPositive = transaction.amount > 0;
              
              return (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${config.bgClassName}`}>
                      <Icon className={`w-4 h-4 ${config.className}`} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{config.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {transaction.description || config.label}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className={`font-semibold ${isPositive ? "text-green-600" : "text-red-600"}`}>
                      {isPositive ? "+" : ""}€{Math.abs(transaction.amount).toFixed(2).replace(".", ",")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(transaction.created_at), "d MMM yyyy", { locale: nl })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TransactionHistory;
