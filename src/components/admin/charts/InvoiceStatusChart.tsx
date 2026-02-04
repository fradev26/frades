import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface InvoiceStatusChartProps {
  data: {
    openInvoicesAmount: number;
    openInvoicesCount: number;
    paidInvoicesAmount?: number;
    paidInvoicesCount?: number;
    overdueInvoicesAmount?: number;
    overdueInvoicesCount?: number;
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

const InvoiceStatusChart = ({ data }: InvoiceStatusChartProps) => {
  const chartData = [
    { 
      name: "Open", 
      value: data.openInvoicesAmount, 
      count: data.openInvoicesCount,
      color: "hsl(38, 92%, 50%)" 
    },
    { 
      name: "Betaald", 
      value: data.paidInvoicesAmount || 0, 
      count: data.paidInvoicesCount || 0,
      color: "hsl(142, 71%, 45%)" 
    },
    { 
      name: "Achterstallig", 
      value: data.overdueInvoicesAmount || 0, 
      count: data.overdueInvoicesCount || 0,
      color: "hsl(0, 84%, 60%)" 
    },
  ].filter(item => item.value > 0 || item.count > 0);

  if (chartData.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium">Factuur Status</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[200px]">
          <p className="text-muted-foreground text-sm">Geen facturen</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Factuur Status</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 12 }} 
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <YAxis 
                tick={{ fontSize: 11 }} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `€${value}`}
                className="fill-muted-foreground"
              />
              <Tooltip 
                formatter={(value: number, name: string, props: any) => [
                  `${formatCurrency(value)} (${props.payload.count} facturen)`,
                  "Bedrag"
                ]}
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  boxShadow: "var(--shadow-md)"
                }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default InvoiceStatusChart;
