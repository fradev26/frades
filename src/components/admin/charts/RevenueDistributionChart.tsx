import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface RevenueDistributionChartProps {
  fradesRevenue: number;
  uberRevenue: number;
  apexRevenue: number;
}

const COLORS = {
  frades: "hsl(142, 71%, 45%)",
  uber: "hsl(210, 80%, 55%)",
  apex: "#f47230",
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);

const RevenueDistributionChart = ({ fradesRevenue, uberRevenue, apexRevenue }: RevenueDistributionChartProps) => {
  const total = fradesRevenue + uberRevenue + apexRevenue;

  const chartData = [
    { name: "Frades", value: fradesRevenue, color: COLORS.frades },
    { name: "Uber", value: uberRevenue, color: COLORS.uber },
    { name: "APEX", value: apexRevenue, color: COLORS.apex },
  ].filter(item => item.value > 0);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Omzetverdeling deze maand</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px] relative">
          {total === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground text-sm">Geen omzet data</p>
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="45%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      formatCurrency(value),
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    iconType="circle"
                    iconSize={8}
                    formatter={(value, entry: any) => {
                      const item = chartData.find(d => d.name === value);
                      return (
                        <span className="text-xs text-muted-foreground">
                          {value}: {item ? formatCurrency(item.value) : ""}
                        </span>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ marginTop: "-20px" }}>
                <span className="text-lg font-bold">{formatCurrency(total)}</span>
                <span className="text-[10px] text-muted-foreground">Totaal</span>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RevenueDistributionChart;
