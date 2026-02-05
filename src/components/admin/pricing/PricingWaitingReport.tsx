import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Timer, Clock, Euro, TrendingUp, TrendingDown, Users, 
  ChevronLeft, ChevronRight, CalendarDays, BarChart3 
} from "lucide-react";
import { useWaitingTimeStats, useWaitingTimeTrend } from "@/hooks/useWaitingTimeStats";
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from "date-fns";
import { nl } from "date-fns/locale";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
};

const formatMinutes = (value: number) => {
  if (value < 60) return `${Math.round(value)} min`;
  const hours = Math.floor(value / 60);
  const mins = Math.round(value % 60);
  return `${hours}u ${mins}m`;
};

export function PricingWaitingReport() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const startDate = startOfMonth(currentDate);
  const endDate = endOfMonth(currentDate);
  
  const { data, isLoading } = useWaitingTimeStats({ startDate, endDate });
  const { trend } = useWaitingTimeTrend();

  const goToPreviousMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-5 w-5 text-primary" />
                Wachttijd Rapportage
              </CardTitle>
              <CardDescription>
                Analyse van wachttijd per chauffeur en trends
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={goToPreviousMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium min-w-[120px] text-center">
                  {format(currentDate, "MMMM yyyy", { locale: nl })}
                </span>
              </div>
              <Button variant="ghost" size="icon" onClick={goToNextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : data ? (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">Totale Wachttijd</span>
                </div>
                <p className="text-2xl font-bold">{formatMinutes(data.overall.totalWaitingMinutes)}</p>
                {trend && (
                  <div className={`flex items-center gap-1 text-xs mt-1 ${trend.minutesChange >= 0 ? 'text-destructive' : 'text-success'}`}>
                    {trend.minutesChange >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    <span>{Math.abs(trend.minutesChange).toFixed(1)}% vs vorige maand</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Euro className="h-4 w-4" />
                  <span className="text-sm">Wachttijd Omzet</span>
                </div>
                <p className="text-2xl font-bold text-primary">{formatCurrency(data.overall.totalWaitingCost)}</p>
                {trend && (
                  <div className={`flex items-center gap-1 text-xs mt-1 ${trend.costChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {trend.costChange >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    <span>{Math.abs(trend.costChange).toFixed(1)}% vs vorige maand</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <BarChart3 className="h-4 w-4" />
                  <span className="text-sm">Gem. Wachttijd</span>
                </div>
                <p className="text-2xl font-bold">{formatMinutes(data.overall.avgWaitingMinutes)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  per rit met wachttijd
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Users className="h-4 w-4" />
                  <span className="text-sm">Ritten met Wachttijd</span>
                </div>
                <p className="text-2xl font-bold">
                  {data.overall.ridesWithWaiting} / {data.overall.totalRides}
                </p>
                <Badge variant={data.overall.waitingPercentage > 30 ? "destructive" : "secondary"} className="mt-1">
                  {data.overall.waitingPercentage.toFixed(1)}%
                </Badge>
              </CardContent>
            </Card>
          </div>

          {/* Daily Chart */}
          {data.byDay.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Dagelijkse Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.byDay}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(value) => format(new Date(value), "d MMM", { locale: nl })}
                        className="text-xs"
                      />
                      <YAxis 
                        yAxisId="left"
                        tickFormatter={(value) => `${value}m`}
                        className="text-xs"
                      />
                      <YAxis 
                        yAxisId="right" 
                        orientation="right"
                        tickFormatter={(value) => `€${value}`}
                        className="text-xs"
                      />
                      <Tooltip 
                        labelFormatter={(value) => format(new Date(value), "EEEE d MMMM", { locale: nl })}
                        formatter={(value: number, name: string) => {
                          if (name === "totalMinutes") return [`${value} min`, "Wachttijd"];
                          if (name === "totalCost") return [formatCurrency(value), "Kosten"];
                          return [value, name];
                        }}
                      />
                      <Area 
                        yAxisId="left"
                        type="monotone" 
                        dataKey="totalMinutes" 
                        stroke="hsl(var(--primary))"
                        fill="hsl(var(--primary) / 0.2)"
                        name="totalMinutes"
                      />
                      <Area 
                        yAxisId="right"
                        type="monotone" 
                        dataKey="totalCost" 
                        stroke="hsl(var(--success))"
                        fill="hsl(var(--success) / 0.2)"
                        name="totalCost"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Per Driver Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Per Chauffeur</CardTitle>
            </CardHeader>
            <CardContent>
              {data.byDriver.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Geen wachttijd data voor deze periode
                </p>
              ) : (
                <div className="space-y-3">
                  {data.byDriver.map((driver) => (
                    <div
                      key={driver.driverId}
                      className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-lg bg-secondary/50"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{driver.driverName}</p>
                        <p className="text-sm text-muted-foreground">
                          {driver.ridesWithWaiting} van {driver.totalRides} ritten met wachttijd
                        </p>
                      </div>

                      <div className="flex items-center gap-4 text-sm">
                        <div className="text-center">
                          <p className="font-medium">{formatMinutes(driver.totalWaitingMinutes)}</p>
                          <p className="text-xs text-muted-foreground">Totaal</p>
                        </div>

                        <div className="text-center">
                          <p className="font-medium">{formatMinutes(driver.avgWaitingMinutes)}</p>
                          <p className="text-xs text-muted-foreground">Gemiddeld</p>
                        </div>

                        <div className="text-center">
                          <p className="font-bold text-primary">{formatCurrency(driver.totalWaitingCost)}</p>
                          <p className="text-xs text-muted-foreground">Omzet</p>
                        </div>

                        <Badge 
                          variant={driver.waitingPercentage > 40 ? "destructive" : driver.waitingPercentage > 20 ? "secondary" : "outline"}
                        >
                          {driver.waitingPercentage.toFixed(0)}%
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Driver Bar Chart */}
          {data.byDriver.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Wachttijd Omzet per Chauffeur</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byDriver} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis type="number" tickFormatter={(value) => `€${value}`} />
                      <YAxis 
                        type="category" 
                        dataKey="driverName" 
                        width={100}
                        className="text-xs"
                      />
                      <Tooltip 
                        formatter={(value: number) => [formatCurrency(value), "Wachttijd Omzet"]}
                      />
                      <Bar 
                        dataKey="totalWaitingCost" 
                        fill="hsl(var(--primary))"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          Geen data beschikbaar
        </div>
      )}
    </div>
  );
}
