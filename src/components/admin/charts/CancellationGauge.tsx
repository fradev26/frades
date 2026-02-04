import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CancellationGaugeProps {
  percentage: number;
  previousPercentage?: number;
}

const getGaugeColor = (percentage: number) => {
  if (percentage <= 5) return "hsl(142, 71%, 45%)";   // Green - healthy (<5%)
  if (percentage <= 10) return "hsl(38, 92%, 50%)";  // Orange - attention (5-10%)
  return "hsl(0, 84%, 60%)";                          // Red - problem (>10%)
};

const CancellationGauge = ({ percentage, previousPercentage }: CancellationGaugeProps) => {
  const clampedPercentage = Math.min(100, Math.max(0, percentage));
  const gaugeColor = getGaugeColor(clampedPercentage);
  
  // For display, we invert the scale (lower is better)
  const displayValue = Math.min(50, clampedPercentage * 2.5); // Scale to gauge
  
  const data = [
    { name: "filled", value: displayValue },
    { name: "empty", value: 50 - displayValue },
  ];

  const getStatusLabel = (pct: number) => {
    if (pct <= 5) return "Gezond";
    if (pct <= 10) return "Aandacht";
    return "Kritiek";
  };

  const getTrendIndicator = () => {
    if (previousPercentage === undefined) return null;
    const diff = percentage - previousPercentage;
    if (Math.abs(diff) < 0.1) return null;
    
    if (diff < 0) {
      return <span className="text-success text-xs">↓ {Math.abs(diff).toFixed(1)}%</span>;
    }
    return <span className="text-destructive text-xs">↑ {diff.toFixed(1)}%</span>;
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Annuleringsratio</CardTitle>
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
              {clampedPercentage.toFixed(1)}%
            </span>
            <span className="text-xs text-muted-foreground mt-1">
              {getStatusLabel(clampedPercentage)}
            </span>
            {getTrendIndicator()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CancellationGauge;
