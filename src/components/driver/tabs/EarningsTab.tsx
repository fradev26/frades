import { useState } from "react";
import { Euro, Car, TrendingUp, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DailyReceiptUpload } from "@/components/driver/DailyReceiptUpload";
import { useDriverEarnings, type EarningsPeriod } from "@/hooks/useDriverEarnings";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";

interface EarningsTabProps {
  driver: CurrentDriverData;
}

const dateLocales: Record<string, typeof nl> = { nl, en: enUS, fr, de };

export const EarningsTab = ({ driver }: EarningsTabProps) => {
  const { t, i18n } = useTranslation("driver");
  const currentLocale = dateLocales[i18n.language] || nl;
  const [period, setPeriod] = useState<EarningsPeriod>("today");

  const { data, isLoading } = useDriverEarnings(period);

  return (
    <div className="space-y-4">
      {/* Period Tabs */}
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
            {/* Stats Cards */}
            <div className="grid grid-cols-3 gap-3">
              <Card>
                <CardContent className="p-4 text-center">
                  <Euro className="w-5 h-5 mx-auto mb-1 text-primary" />
                  <p className="text-2xl font-bold text-primary">
                    €{data?.totalEarnings.toFixed(2) || "0.00"}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("earnings.total")}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <Car className="w-5 h-5 mx-auto mb-1 text-foreground" />
                  <p className="text-2xl font-bold text-foreground">
                    {data?.ridesCount || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("earnings.ridesCount")}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <TrendingUp className="w-5 h-5 mx-auto mb-1 text-foreground" />
                  <p className="text-2xl font-bold text-foreground">
                    €{data?.averagePerRide.toFixed(2) || "0.00"}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("earnings.averagePerRide")}</p>
                </CardContent>
              </Card>
            </div>

            {/* Completed Rides List */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t("earnings.completedRides")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {!data?.completedRides.length ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    {t("earnings.noEarnings")}
                  </p>
                ) : (
                  data.completedRides.map((ride) => (
                    <div
                      key={ride.id}
                      className="flex items-center justify-between p-3 bg-secondary rounded-lg"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {ride.pickup_location.split(",")[0]} → {ride.dropoff_location.split(",")[0]}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {ride.completed_at && format(new Date(ride.completed_at), "d MMM HH:mm", { locale: currentLocale })}
                          {ride.customer_name && ` • ${ride.customer_name}`}
                        </p>
                      </div>
                      <div className="text-right ml-3">
                        <p className="text-sm font-semibold text-primary">
                          €{(ride.price || 0).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Daily Receipt Upload */}
      <DailyReceiptUpload driverId={driver.id} />
    </div>
  );
};
