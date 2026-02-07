import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DriverScheduleView } from "@/components/driver/DriverScheduleView";
import { DriverAvailabilityGrid } from "@/components/driver/DriverAvailabilityGrid";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";
import { cn } from "@/lib/utils";

interface WeekPlanningTabProps {
  driver: CurrentDriverData;
}

export const WeekPlanningTab = ({ driver }: WeekPlanningTabProps) => {
  const { t } = useTranslation("driver");
  const [showAvailability, setShowAvailability] = useState(false);

  return (
    <div className="space-y-4">
      {/* Week Schedule */}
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

      {/* Availability Grid - Collapsible */}
      <Collapsible open={showAvailability} onOpenChange={setShowAvailability}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="pb-3 cursor-pointer hover:bg-muted/50 transition-colors">
              <CardTitle className="text-base flex items-center justify-between">
                {t("availability.workHours", "Werkuren Instellen")}
                <ChevronDown className={cn(
                  "w-4 h-4 text-muted-foreground transition-transform",
                  showAvailability && "rotate-180"
                )} />
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="pt-0">
              <DriverAvailabilityGrid driverId={driver.id} />
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
};
