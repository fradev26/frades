import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DriverAvailabilityPieChartProps {
  data: {
    online: number;
    offline: number;
    onRide: number;
    onBreak: number;
  };
}

const COLORS = {
  online: "hsl(142, 71%, 45%)",    // Green
  onRide: "hsl(221, 83%, 53%)",   // Blue
  onBreak: "hsl(38, 92%, 50%)",   // Orange
  offline: "hsl(220, 9%, 46%)",    // Gray
};

const DriverAvailabilityPieChart = ({ data }: DriverAvailabilityPieChartProps) => {
  const chartData = [
    { name: "Online", value: data.online, color: COLORS.online },
    { name: "In rit", value: data.onRide, color: COLORS.onRide },
    { name: "Pauze", value: data.onBreak, color: COLORS.onBreak },
    { name: "Offline", value: data.offline, color: COLORS.offline },
  ].filter(item => item.value > 0);

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium">Chauffeur Beschikbaarheid</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[200px]">
          <p className="text-muted-foreground text-sm">Geen chauffeurs</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Chauffeur Beschikbaarheid</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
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
                  `${value} (${((value / total) * 100).toFixed(0)}%)`,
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
        </div>
      </CardContent>
    </Card>
  );
};

export default DriverAvailabilityPieChart;
