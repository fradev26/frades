import { useState, useMemo } from "react";
import { format, startOfWeek, addDays, getWeek, isToday, addWeeks, subWeeks } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Loader2, Car } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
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

  const { data: rides = [], isLoading } = useDriverRidesForWeek(currentWeekStart);
  
  const ridesByDay = useMemo(() => 
    groupRidesByDay(rides, currentWeekStart),
    [rides, currentWeekStart]
  );

  const weekNumber = getWeek(currentWeekStart, { weekStartsOn: 1 });
  const weekEnd = addDays(currentWeekStart, 6);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
  const totalRidesThisWeek = rides.length;

  const daysWithRides = weekDays.filter(day => (ridesByDay[formatLocalDate(day)] || []).length > 0);

  return (
    <div className="space-y-4">
      {/* Week Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCurrentWeekStart(prev => subWeeks(prev, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-center min-w-[180px]">
            <p className="font-semibold">{t("schedule.week")} {weekNumber}</p>
            <p className="text-sm text-muted-foreground">
              {format(currentWeekStart, "d MMM", { locale: currentLocale })} - {format(weekEnd, "d MMM", { locale: currentLocale })}
            </p>
          </div>
          <Button variant="outline" size="icon" onClick={() => setCurrentWeekStart(prev => addWeeks(prev, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}>
            {t("schedule.today")}
          </Button>
          <div className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Car className="h-4 w-4" />
            <span>{totalRidesThisWeek} {t("schedule.rides")}</span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : daysWithRides.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          {t("schedule.noRides")}
        </p>
      ) : (
        <div className="space-y-3">
          {daysWithRides.map((day) => {
            const dateKey = formatLocalDate(day);
            const dayRides = ridesByDay[dateKey] || [];
            const dayIsToday = isToday(day);
            const dayIndex = (day.getDay() + 6) % 7;

            return (
              <div key={dateKey}>
                <div className={cn(
                  "flex items-center gap-3 px-2 py-2 rounded-lg mb-1",
                  dayIsToday && "bg-primary/5"
                )}>
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0",
                    dayIsToday ? "bg-primary text-primary-foreground" : "bg-muted"
                  )}>
                    <span className="text-[10px] font-medium leading-none">{dayNames[dayIndex]}</span>
                    <span className="text-sm font-bold leading-none mt-0.5">{format(day, "d")}</span>
                  </div>
                  <div>
                    <p className={cn("text-sm font-medium", dayIsToday && "text-primary")}>
                      {format(day, "EEEE d MMMM", { locale: currentLocale })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dayRides.length} {t("schedule.rides")}
                    </p>
                  </div>
                </div>
                <div className="space-y-2 pl-2">
                  {dayRides.map((ride) => (
                    <ScheduleRideCard key={ride.id} ride={ride} onClick={() => setSelectedRide(ride)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ScheduleRideDetailDialog
        ride={selectedRide}
        open={!!selectedRide}
        onOpenChange={(open) => !open && setSelectedRide(null)}
      />
    </div>
  );
}
