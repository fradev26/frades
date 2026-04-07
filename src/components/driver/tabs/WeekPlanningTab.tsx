import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DriverScheduleView } from "@/components/driver/DriverScheduleView";
import { DriverAvailabilityGrid } from "@/components/driver/DriverAvailabilityGrid";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";

interface WeekPlanningTabProps {
  driver: CurrentDriverData;
}

export const WeekPlanningTab = ({ driver }: WeekPlanningTabProps) => {
  const { t } = useTranslation("driver");

  return (
    <div className="space-y-4">
      <Tabs defaultValue="planning" className="w-full">
        <TabsList className="w-full mb-4">
          <TabsTrigger value="planning" className="flex-1">
            {t("schedule.weekPlanning", "Weekplanning")}
          </TabsTrigger>
          <TabsTrigger value="rides" className="flex-1">
            {t("schedule.ridesList", "Ritten")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="planning">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {t("schedule.workHours")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DriverAvailabilityGrid driverId={driver.id} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rides">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {t("schedule.weekOverview", "Weekoverzicht")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DriverScheduleView driverId={driver.id} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
