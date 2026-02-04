import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface RidesVolumeChartProps {
  data: {
    ridesToday: number;
    ridesThisWeek: number;
    ridesThisMonth: number;
    ridesLastMonth: number;
  };
}

const RidesVolumeChart = ({ data }: RidesVolumeChartProps) => {
  const chartData = [
    { name: "Vandaag", value: data.ridesToday, color: "hsl(221, 83%, 53%)" },
    { name: "Week", value: data.ridesThisWeek, color: "hsl(221, 83%, 60%)" },
    { name: "Maand", value: data.ridesThisMonth, color: "hsl(221, 83%, 45%)" },
    { name: "Vorige", value: data.ridesLastMonth, color: "hsl(221, 83%, 70%)" },
  ];

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Ritten Volume</CardTitle>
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
                className="fill-muted-foreground"
              />
              <Tooltip 
                formatter={(value: number) => [`${value} ritten`, "Aantal"]}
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

export default RidesVolumeChart;
