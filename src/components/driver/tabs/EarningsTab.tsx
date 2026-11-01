import { useState } from "react";
import { Euro, Car, TrendingUp, Loader2, Trophy, ChevronDown, ChevronUp, ArrowUp, ArrowDown, Building2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DailyReceiptUpload } from "@/components/driver/DailyReceiptUpload";
import { DriverLeaderboardSheet } from "@/components/driver/DriverLeaderboardSheet";
import { useDriverEarnings, useWeekComparison, type EarningsPeriod } from "@/hooks/useDriverEarnings";
import { useDriverLeaderboard, type Period } from "@/hooks/useDriverLeaderboard";
import { useCurrentDriver, type CurrentDriverData } from "@/hooks/useCurrentDriver";
import { useCompanyRevenue } from "@/hooks/useCompanyRevenue";
import { cn } from "@/lib/utils";
import { MyBalanceCard } from "@/components/driver/MyBalanceCard";

interface EarningsTabProps {
  driver: CurrentDriverData;
}

const dateLocales: Record<string, typeof nl> = { nl, en: enUS, fr, de };

const periodToLeaderboard: Record<EarningsPeriod, Period> = {
  today: "today",
  week: "week",
  month: "month",
};

const rankEmoji = (rank: number) => {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
};

const statusColor: Record<string, string> = {
  online: "bg-green-500",
  offline: "bg-muted-foreground",
  on_ride: "bg-blue-500",
  break: "bg-yellow-500",
};

export const EarningsTab = ({ driver }: EarningsTabProps) => {
  const { t, i18n } = useTranslation("driver");
  const currentLocale = dateLocales[i18n.language] || nl;
  const [period, setPeriod] = useState<EarningsPeriod>("today");
  const [ridesOpen, setRidesOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const { data, isLoading } = useDriverEarnings(period);
  const { data: weekComparison } = useWeekComparison();
  const { data: leaderboard } = useDriverLeaderboard("revenue", periodToLeaderboard[period]);
  const { data: companyData } = useCompanyRevenue(period);

  const fmt = (n: number) => `€${n.toFixed(2)}`;

  return (
    <div className="space-y-4">
      <MyBalanceCard />
      <p className="text-xs text-muted-foreground">{t("earnings.exclVat")}</p>
      <Tabs value={period} onValueChange={(v) => setPeriod(v as EarningsPeriod)}>
        <TabsList className="w-full bg-secondary">
          <TabsTrigger value="today" className="flex-1">{t("earnings.today")}</TabsTrigger>
          <TabsTrigger value="week" className="flex-1">{t("earnings.thisWeek")}</TabsTrigger>
          <TabsTrigger value="month" className="flex-1">{t("earnings.thisMonth")}</TabsTrigger>
        </TabsList>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <TabsContent value={period} className="mt-4 space-y-4">
            {/* KPI Cards */}
            <div className="grid grid-cols-3 gap-2">
              <Card>
                <CardContent className="p-3 text-center">
                  <Euro className="w-4 h-4 mx-auto mb-1 text-primary" />
                  <p className="text-lg font-bold text-primary">
                    {fmt(data?.totalEarnings || 0)}
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-tight">{t("earnings.total")}</p>
                  {period === "week" && weekComparison && weekComparison.avgWeeklyRevenue > 0 && (
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-1 text-[9px] px-1 py-0",
                        weekComparison.isAboveAverage ? "border-green-500 text-green-600" : "border-destructive text-destructive"
                      )}
                    >
                      {weekComparison.isAboveAverage ? "↑" : "↓"}
                      {Math.abs(weekComparison.comparisonPercent)}% {t("earnings.vsAverage")}
                    </Badge>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <Car className="w-4 h-4 mx-auto mb-1 text-foreground" />
                  <p className="text-lg font-bold text-foreground">
                    {data?.ridesCount || 0}
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-tight">{t("earnings.ridesCount")}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <TrendingUp className="w-4 h-4 mx-auto mb-1 text-foreground" />
                  <p className="text-lg font-bold text-foreground">
                    {fmt(data?.averagePerRide || 0)}
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-tight">{t("earnings.averagePerRide")}</p>
                </CardContent>
              </Card>
            </div>

            {/* Revenue Split */}
            {data && (data.fradesRevenue > 0 || data.uberRevenue > 0 || data.externalRevenue > 0) && (
              <div className="flex gap-2">
                <div className="flex-1 bg-primary/10 rounded-lg p-2 text-center">
                  <p className="text-xs font-semibold text-primary">{fmt(data.fradesRevenue)}</p>
                  <p className="text-[10px] text-muted-foreground">Frades</p>
                </div>
                <div className="flex-1 bg-muted rounded-lg p-2 text-center">
                  <p className="text-xs font-semibold text-foreground">{fmt(data.uberRevenue)}</p>
                  <p className="text-[10px] text-muted-foreground">Uber ({data.uberRides} {t("schedule.rides")})</p>
                </div>
                {data.externalRevenue !== 0 && <div className="flex-1 bg-muted rounded-lg p-2 text-center">
                  <p className="text-xs font-semibold text-foreground">{fmt(data.externalRevenue)}</p>
                  <p className="text-[10px] text-muted-foreground">{t("earnings.external")}</p>
                </div>}
              </div>
            )}

            {/* Company Revenue */}
            {companyData && companyData.totalRevenue > 0 && (
              <Card>
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">{t("earnings.companyRevenue")}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <p className="text-sm font-bold text-foreground">{fmt(companyData.totalRevenue)}</p>
                      <p className="text-[10px] text-muted-foreground">{t("earnings.total")}</p>
                    </div>
                    <div className="bg-primary/10 rounded-lg p-2 text-center">
                      <p className="text-sm font-bold text-primary">{fmt(companyData.fradesRevenue)}</p>
                      <p className="text-[10px] text-muted-foreground">Frades ({companyData.fradesRides})</p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <p className="text-sm font-bold text-foreground">{fmt(companyData.uberRevenue)}</p>
                      <p className="text-[10px] text-muted-foreground">Uber</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center">
                    {companyData.activeDrivers} {t("earnings.activeDrivers")}
                  </p>
                </CardContent>
              </Card>
            )}

            {period === "week" && weekComparison && weekComparison.avgWeeklyRevenue > 0 && (
              <Card>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-foreground">{t("earnings.weekComparison")}</p>
                    <Badge
                      variant={weekComparison.isAboveAverage ? "default" : "destructive"}
                      className="text-xs"
                    >
                      {weekComparison.isAboveAverage ? (
                        <ArrowUp className="w-3 h-3 mr-1" />
                      ) : (
                        <ArrowDown className="w-3 h-3 mr-1" />
                      )}
                      {Math.abs(weekComparison.comparisonPercent)}%
                    </Badge>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{fmt(weekComparison.currentWeekRevenue)}</span>
                      <span>{t("earnings.avgWeekRevenue")}: {fmt(weekComparison.avgWeeklyRevenue)}</span>
                    </div>
                    <Progress
                      value={Math.min((weekComparison.currentWeekRevenue / weekComparison.avgWeeklyRevenue) * 100, 150)}
                      className={cn(
                        "h-3",
                        weekComparison.isAboveAverage ? "[&>div]:bg-green-500" : "[&>div]:bg-destructive"
                      )}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{t("earnings.avgWeekRides")}: {weekComparison.avgWeeklyRides}</span>
                    <span>{t("earnings.ridesCount")}: {weekComparison.currentWeekRides}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Leaderboard — clickable */}
            {leaderboard && leaderboard.length > 0 && (
              <Card
                className="cursor-pointer hover:ring-1 hover:ring-primary/30 transition-all"
                onClick={() => setLeaderboardOpen(true)}
              >
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-500" />
                    {t("earnings.leaderboard")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-3 space-y-1">
                  {leaderboard.map((entry, idx) => {
                    const isMe = entry.id === driver.id;
                    return (
                      <div
                        key={entry.id}
                        className={cn(
                          "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm",
                          isMe && "bg-primary/10 ring-1 ring-primary/20"
                        )}
                      >
                        <span className="w-7 text-center font-semibold text-xs shrink-0">
                          {rankEmoji(idx + 1)}
                        </span>
                        <div className="relative shrink-0">
                          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground">
                            {entry.name.charAt(0).toUpperCase()}
                          </div>
                          <div className={cn(
                            "absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background",
                            statusColor[entry.status] || "bg-muted-foreground"
                          )} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={cn("text-xs truncate", isMe && "font-semibold")}>
                            {entry.name}{isMe && ` (${t("earnings.you")})`}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-semibold text-primary">{fmt(entry.totalRevenue)}</p>
                          <p className="text-[10px] text-muted-foreground">{entry.totalRides} {t("schedule.rides")}</p>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Completed Rides (Collapsible) */}
            <Collapsible open={ridesOpen} onOpenChange={setRidesOpen}>
              <Card>
                <CollapsibleTrigger className="w-full">
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm">{t("earnings.completedRides")} ({data?.completedRides.length || 0})</CardTitle>
                    {ridesOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="space-y-2 pt-0">
                    {!data?.completedRides.length ? (
                      <p className="text-sm text-muted-foreground text-center py-6">
                        {t("earnings.noEarnings")}
                      </p>
                    ) : (
                      data.completedRides.map((ride) => (
                        <div
                          key={ride.id}
                          className="flex items-center justify-between p-2.5 bg-secondary rounded-lg"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground truncate">
                              {ride.pickup_location.split(",")[0]} → {ride.dropoff_location.split(",")[0]}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {ride.completed_at && format(new Date(ride.completed_at), "d MMM HH:mm", { locale: currentLocale })}
                              {ride.customer_name && ` • ${ride.customer_name}`}
                            </p>
                          </div>
                          <p className="text-xs font-semibold text-primary ml-2">
                            {fmt(ride.price || 0)}
                          </p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          </TabsContent>
        )}
      </Tabs>

      <DailyReceiptUpload driverId={driver.id} />

      <DriverLeaderboardSheet
        open={leaderboardOpen}
        onOpenChange={setLeaderboardOpen}
        currentDriverId={driver.id}
        initialPeriod={periodToLeaderboard[period]}
      />
    </div>
  );
};
