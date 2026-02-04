import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface WalletDistributionChartProps {
  data: {
    totalWalletBalance: number;
    walletCustomerCount: number;
    customersWithBalance?: number;
    customersWithoutBalance?: number;
  };
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const WalletDistributionChart = ({ data }: WalletDistributionChartProps) => {
  // If we don't have breakdown data, just show the total
  const hasBalance = data.customersWithBalance ?? data.walletCustomerCount;
  const withoutBalance = data.customersWithoutBalance ?? 0;

  const chartData = [
    { name: "Met saldo", value: hasBalance, color: "hsl(142, 71%, 45%)" },
    { name: "Zonder saldo", value: withoutBalance, color: "hsl(220, 9%, 46%)" },
  ].filter(item => item.value > 0);

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Wallet Verdeling</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          {total === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground text-sm">Geen wallet data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number, name: string) => [
                    `${value} klanten`,
                    name
                  ]}
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))", 
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    boxShadow: "var(--shadow-md)"
                  }}
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={36}
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="text-center mt-2">
          <span className="text-sm font-medium">{formatCurrency(data.totalWalletBalance)}</span>
          <span className="text-xs text-muted-foreground ml-1">totaal saldo</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default WalletDistributionChart;
