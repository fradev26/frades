import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface RevenueBarChartProps {
  data: {
    revenueToday: number;
    revenueThisWeek: number;
    revenueThisMonth: number;
    revenueLastMonth: number;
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

const RevenueBarChart = ({ data }: RevenueBarChartProps) => {
  const chartData = [
    { name: "Vandaag", value: data.revenueToday, color: "hsl(142, 71%, 45%)" },
    { name: "Week", value: data.revenueThisWeek, color: "hsl(142, 71%, 55%)" },
    { name: "Maand", value: data.revenueThisMonth, color: "hsl(142, 71%, 40%)" },
    { name: "Vorige", value: data.revenueLastMonth, color: "hsl(142, 71%, 65%)" },
  ];

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Omzet Vergelijking</CardTitle>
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
                formatter={(value: number) => [formatCurrency(value), "Omzet"]}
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

export default RevenueBarChart;
