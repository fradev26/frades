import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface OccupancyGaugeProps {
  percentage: number;
  label?: string;
}

const getGaugeColor = (percentage: number) => {
  if (percentage >= 70) return "hsl(142, 71%, 45%)"; // Green - healthy
  if (percentage >= 40) return "hsl(38, 92%, 50%)";  // Orange - attention
  return "hsl(0, 84%, 60%)";                          // Red - problem
};

const OccupancyGauge = ({ percentage, label = "Bezettingsgraad" }: OccupancyGaugeProps) => {
  const clampedPercentage = Math.min(100, Math.max(0, percentage));
  const gaugeColor = getGaugeColor(clampedPercentage);
  
  const data = [
    { name: "filled", value: clampedPercentage },
    { name: "empty", value: 100 - clampedPercentage },
  ];

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="60%"
                startAngle={180}
                endAngle={0}
                innerRadius={60}
                outerRadius={80}
                paddingAngle={0}
                dataKey="value"
              >
                <Cell fill={gaugeColor} />
                <Cell fill="hsl(var(--muted))" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center mt-8">
            <span 
              className="text-3xl font-bold"
              style={{ color: gaugeColor }}
            >
              {clampedPercentage}%
            </span>
            <span className="text-xs text-muted-foreground mt-1">
              {clampedPercentage >= 70 ? "Gezond" : clampedPercentage >= 40 ? "Matig" : "Laag"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OccupancyGauge;
