import { Card, CardContent } from "@/components/ui/card";
import { DriverScheduleView } from "@/components/driver/DriverScheduleView";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";

interface WeekPlanningTabProps {
  driver: CurrentDriverData;
}

export const WeekPlanningTab = ({ driver }: WeekPlanningTabProps) => {
  return (
    <Card>
      <CardContent className="p-3">
        <DriverScheduleView driverId={driver.id} />
      </CardContent>
    </Card>
  );
};
