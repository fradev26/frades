import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { BarChart3, Clock, Euro, TrendingUp, Users, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { useDriverUtilization, calculateUtilizationSummary, getDriverSummaries } from "@/hooks/useDriverUtilization";
import { format, subDays, addDays, startOfMonth, endOfMonth } from "date-fns";
import { nl } from "date-fns/locale";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
};

const formatPercent = (value: number) => {
  return `${value.toFixed(1)}%`;
};

const formatHours = (value: number) => {
  return `${value.toFixed(1)}u`;
};

export function PricingUtilization() {
  const [dateRange, setDateRange] = useState<"week" | "month" | "custom">("month");
  const [customStart, setCustomStart] = useState<Date>(startOfMonth(new Date()));
  const [customEnd, setCustomEnd] = useState<Date>(endOfMonth(new Date()));

  const getDateRange = () => {
    if (dateRange === "week") {
      return { startDate: subDays(new Date(), 7), endDate: new Date() };
    } else if (dateRange === "month") {
      return { startDate: startOfMonth(new Date()), endDate: endOfMonth(new Date()) };
    }
    return { startDate: customStart, endDate: customEnd };
  };

  const { startDate, endDate } = getDateRange();
  const { data: entries = [], isLoading } = useDriverUtilization({ startDate, endDate });

  const overallSummary = calculateUtilizationSummary(entries);
  const driverSummaries = getDriverSummaries(entries);

  const goToPreviousPeriod = () => {
    if (dateRange === "week") {
      setCustomStart(subDays(customStart, 7));
      setCustomEnd(subDays(customEnd, 7));
    } else {
      const newStart = new Date(customStart);
      newStart.setMonth(newStart.getMonth() - 1);
      setCustomStart(startOfMonth(newStart));
      setCustomEnd(endOfMonth(newStart));
    }
    setDateRange("custom");
  };

  const goToNextPeriod = () => {
    if (dateRange === "week") {
      setCustomStart(addDays(customStart, 7));
      setCustomEnd(addDays(customEnd, 7));
    } else {
      const newStart = new Date(customStart);
      newStart.setMonth(newStart.getMonth() + 1);
      setCustomStart(startOfMonth(newStart));
      setCustomEnd(endOfMonth(newStart));
    }
    setDateRange("custom");
  };

  const getUtilizationColor = (percent: number) => {
    if (percent >= 70) return "text-success";
    if (percent >= 50) return "text-warning";
    return "text-destructive";
  };

  const getUtilizationBadge = (percent: number): "default" | "secondary" | "destructive" => {
    if (percent >= 70) return "default";
    if (percent >= 50) return "secondary";
    return "destructive";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Chauffeur Bezettingsgraad
              </CardTitle>
              <CardDescription>
                Analyse van shift-uren vs actieve rit-uren
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={goToPreviousPeriod}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  {format(startDate, "d MMM", { locale: nl })} - {format(endDate, "d MMM yyyy", { locale: nl })}
                </span>
              </div>
              <Button variant="ghost" size="icon" onClick={goToNextPeriod}>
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
      ) : (
        <>
          {/* Overall Summary */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">Shift uren</span>
                </div>
                <p className="text-2xl font-bold">{formatHours(overallSummary.totalShiftHours)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatHours(overallSummary.totalActiveHours)} actief
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-sm">Bezettingsgraad</span>
                </div>
                <p className={`text-2xl font-bold ${getUtilizationColor(overallSummary.avgUtilization)}`}>
                  {formatPercent(overallSummary.avgUtilization)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Target: 70%+
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Euro className="h-4 w-4" />
                  <span className="text-sm">€/Shift uur</span>
                </div>
                <p className="text-2xl font-bold">{formatCurrency(overallSummary.avgRevenuePerShiftHour)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatCurrency(overallSummary.avgRevenuePerActiveHour)} per actief uur
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Users className="h-4 w-4" />
                  <span className="text-sm">Totaal</span>
                </div>
                <p className="text-2xl font-bold">{formatCurrency(overallSummary.totalRevenue)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {overallSummary.totalRides} ritten
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Per Driver Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Per Chauffeur</CardTitle>
            </CardHeader>
            <CardContent>
              {driverSummaries.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Geen data beschikbaar voor deze periode
                </p>
              ) : (
                <div className="space-y-3">
                  {driverSummaries.map(({ driverId, driverName, summary }) => (
                    <div
                      key={driverId}
                      className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-lg bg-secondary/50"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{driverName || "Onbekend"}</p>
                        <p className="text-sm text-muted-foreground">
                          {summary.totalRides} ritten • {formatHours(summary.totalActiveHours)} actief
                        </p>
                      </div>

                      <div className="flex items-center gap-4 text-sm">
                        <div className="text-center">
                          <Badge variant={getUtilizationBadge(summary.avgUtilization)}>
                            {formatPercent(summary.avgUtilization)}
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">Bezetting</p>
                        </div>

                        <div className="text-center">
                          <p className="font-medium">{formatCurrency(summary.avgRevenuePerShiftHour)}</p>
                          <p className="text-xs text-muted-foreground">€/shift uur</p>
                        </div>

                        <div className="text-center">
                          <p className="font-bold text-primary">{formatCurrency(summary.totalRevenue)}</p>
                          <p className="text-xs text-muted-foreground">Totaal</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Insights */}
          <Card className="bg-secondary/30">
            <CardContent className="pt-6">
              <h4 className="font-medium text-sm mb-3">Inzichten</h4>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div className="p-3 rounded-lg bg-background">
                  <p className="text-muted-foreground mb-1">Idle tijd</p>
                  <p className="font-medium">
                    {formatHours(overallSummary.totalShiftHours - overallSummary.totalActiveHours)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatPercent(100 - overallSummary.avgUtilization)} van shift-tijd onbenut
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-background">
                  <p className="text-muted-foreground mb-1">Gemiste omzet potentieel</p>
                  <p className="font-medium">
                    {formatCurrency(
                      (overallSummary.totalShiftHours - overallSummary.totalActiveHours) *
                        overallSummary.avgRevenuePerActiveHour
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Bij 100% bezetting
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
