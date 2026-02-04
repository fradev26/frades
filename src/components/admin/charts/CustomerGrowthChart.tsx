import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CustomerGrowthChartProps {
  data: {
    newCustomersThisMonth: number;
    newCustomersLastMonth: number;
    activeCustomers: number;
  };
}

const CustomerGrowthChart = ({ data }: CustomerGrowthChartProps) => {
  const chartData = [
    { 
      name: "Vorige maand", 
      nieuw: data.newCustomersLastMonth,
    },
    { 
      name: "Deze maand", 
      nieuw: data.newCustomersThisMonth,
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Klant Groei</CardTitle>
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
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  boxShadow: "var(--shadow-md)"
                }}
              />
              <Bar 
                dataKey="nieuw" 
                name="Nieuwe klanten"
                fill="hsl(280, 65%, 60%)" 
                radius={[4, 4, 0, 0]} 
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 text-center">
          <span className="text-sm text-muted-foreground">
            {data.activeCustomers} actieve klanten
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomerGrowthChart;
