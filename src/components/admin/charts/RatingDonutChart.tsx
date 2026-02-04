import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star } from "lucide-react";

interface RatingDonutChartProps {
  data: {
    averageRating: number;
    totalRatedRides: number;
    ratingDistribution?: {
      five: number;
      four: number;
      three: number;
      twoOrLess: number;
    };
  };
}

const COLORS = {
  five: "hsl(142, 71%, 45%)",     // Green
  four: "hsl(142, 71%, 60%)",     // Light green
  three: "hsl(38, 92%, 50%)",     // Orange
  twoOrLess: "hsl(0, 84%, 60%)",  // Red
};

const RatingDonutChart = ({ data }: RatingDonutChartProps) => {
  const distribution = data.ratingDistribution || {
    five: data.totalRatedRides,
    four: 0,
    three: 0,
    twoOrLess: 0,
  };

  const chartData = [
    { name: "5 ★", value: distribution.five, color: COLORS.five },
    { name: "4 ★", value: distribution.four, color: COLORS.four },
    { name: "3 ★", value: distribution.three, color: COLORS.three },
    { name: "≤2 ★", value: distribution.twoOrLess, color: COLORS.twoOrLess },
  ].filter(item => item.value > 0);

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Rating Verdeling</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px] relative">
          {total === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground text-sm">Geen ratings</p>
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
              <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ marginTop: "-20px" }}>
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="text-xl font-bold">
                    {data.averageRating > 0 ? data.averageRating.toFixed(1) : "-"}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground">{total} beoordelingen</span>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RatingDonutChart;
