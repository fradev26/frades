import { useState, useMemo } from "react";
import { format, startOfWeek, addDays, getWeek, isToday, addWeeks, subWeeks } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Loader2, Car, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useDriverRidesForWeek, groupRidesByDay } from "@/hooks/useDriverRidesForWeek";
import { ScheduleRideCard } from "./ScheduleRideCard";
import { ScheduleRideDetailDialog } from "./ScheduleRideDetailDialog";
import { DriverRide } from "@/hooks/useDriverRides";
import { cn } from "@/lib/utils";

interface DriverScheduleViewProps {
  driverId: string;
}

const dateLocales: Record<string, typeof nl> = { nl, en: enUS, fr, de };

export function DriverScheduleView({ driverId }: DriverScheduleViewProps) {
  const { t, i18n } = useTranslation("driver");
  const currentLocale = dateLocales[i18n.language] || nl;
  const [selectedRide, setSelectedRide] = useState<DriverRide | null>(null);
  
  const dayNames = [
    t("days.mon"), t("days.tue"), t("days.wed"), t("days.thu"), 
    t("days.fri"), t("days.sat"), t("days.sun")
  ];
  
  const [currentWeekStart, setCurrentWeekStart] = useState(() => 
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const formatLocalDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const [expandedDay, setExpandedDay] = useState<string | null>(
    formatLocalDate(new Date())
  );

  const { data: rides = [], isLoading } = useDriverRidesForWeek(currentWeekStart);
  
  const ridesByDay = useMemo(() => 
    groupRidesByDay(rides, currentWeekStart),
    [rides, currentWeekStart]
  );

  const weekNumber = getWeek(currentWeekStart, { weekStartsOn: 1 });
  const weekEnd = addDays(currentWeekStart, 6);

  const handlePreviousWeek = () => {
    setCurrentWeekStart(prev => subWeeks(prev, 1));
  };

  const handleNextWeek = () => {
    setCurrentWeekStart(prev => addWeeks(prev, 1));
  };

  const handleToday = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
    setExpandedDay(formatLocalDate(new Date()));
  };

  const handleRideClick = (ride: DriverRide) => {
    setSelectedRide(ride);
  };

  // Generate array of 7 days for the current week
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));

  const totalRidesThisWeek = rides.length;

  return (
    <div className="space-y-4">
      {/* Week Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handlePreviousWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-center min-w-[180px]">
            <p className="font-semibold">
              {t("schedule.week")} {weekNumber}
            </p>
            <p className="text-sm text-muted-foreground">
              {format(currentWeekStart, "d MMM", { locale: currentLocale })} - {format(weekEnd, "d MMM", { locale: currentLocale })}
            </p>
          </div>
          <Button variant="outline" size="icon" onClick={handleNextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleToday}>
            {t("schedule.today")}
          </Button>
          <div className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Car className="h-4 w-4" />
            <span>{totalRidesThisWeek} {t("schedule.rides")}</span>
          </div>
        </div>
      </div>

      {/* Week Grid - Desktop */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {/* Desktop Grid View */}
          <div className="hidden md:grid grid-cols-7 gap-2">
            {weekDays.map((day, index) => {
              const dateKey = formatLocalDate(day);
              const dayRides = ridesByDay[dateKey] || [];
              const dayIsToday = isToday(day);

              return (
                <div 
                  key={dateKey}
                  className={cn(
                    "min-h-[200px] rounded-lg border p-2",
                    dayIsToday && "bg-primary/5 border-primary/30"
                  )}
                >
                  {/* Day Header */}
                  <div className={cn(
                    "text-center pb-2 border-b mb-2",
                    dayIsToday && "border-primary/30"
                  )}>
                    <p className={cn(
                      "text-xs font-medium",
                      dayIsToday ? "text-primary" : "text-muted-foreground"
                    )}>
                      {dayNames[index]}
                    </p>
                    <p className={cn(
                      "text-lg font-bold",
                      dayIsToday && "text-primary"
                    )}>
                      {format(day, "d")}
                    </p>
                  </div>

                  {/* Rides */}
                  <div className="space-y-2">
                    {dayRides.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        {t("schedule.noRides")}
                      </p>
                    ) : (
                      dayRides.map((ride) => (
                        <ScheduleRideCard
                          key={ride.id}
                          ride={ride}
                          onClick={() => handleRideClick(ride)}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Accordion View */}
          <div className="md:hidden space-y-2">
            {weekDays.map((day, index) => {
              const dateKey = formatLocalDate(day);
              const dayRides = ridesByDay[dateKey] || [];
              const dayIsToday = isToday(day);
              const isExpanded = expandedDay === dateKey;

              return (
                <Collapsible
                  key={dateKey}
                  open={isExpanded}
                  onOpenChange={(open) => setExpandedDay(open ? dateKey : null)}
                >
                  <CollapsibleTrigger asChild>
                    <button
                      className={cn(
                        "w-full flex items-center justify-between p-3 rounded-lg border transition-colors",
                        dayIsToday && "bg-primary/5 border-primary/30",
                        isExpanded && "bg-secondary"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-lg flex flex-col items-center justify-center",
                          dayIsToday ? "bg-primary text-primary-foreground" : "bg-muted"
                        )}>
                          <span className="text-[10px] font-medium leading-none">
                            {dayNames[index]}
                          </span>
                          <span className="text-sm font-bold leading-none mt-0.5">
                            {format(day, "d")}
                          </span>
                        </div>
                        <div className="text-left">
                          <p className={cn(
                            "text-sm font-medium",
                            dayIsToday && "text-primary"
                          )}>
                            {format(day, "EEEE", { locale: currentLocale })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {dayRides.length} {t("schedule.rides")}
                          </p>
                        </div>
                      </div>
                      <ChevronDown className={cn(
                        "h-4 w-4 text-muted-foreground transition-transform",
                        isExpanded && "rotate-180"
                      )} />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-2 space-y-2">
                    {dayRides.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4 bg-secondary/50 rounded-lg">
                        {t("schedule.noRides")}
                      </p>
                    ) : (
                      dayRides.map((ride) => (
                        <ScheduleRideCard
                          key={ride.id}
                          ride={ride}
                          onClick={() => handleRideClick(ride)}
                        />
                      ))
                    )}
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </div>

          {/* Mobile tip removed - now using accordion */}
        </>
      )}

      {/* Ride Detail Dialog */}
      <ScheduleRideDetailDialog
        ride={selectedRide}
        open={!!selectedRide}
        onOpenChange={(open) => !open && setSelectedRide(null)}
      />
    </div>
  );
}
