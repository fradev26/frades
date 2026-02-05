import { useState, useMemo } from "react";
import { format, startOfWeek, addDays, getWeek, isSameDay, isToday, addWeeks, subWeeks } from "date-fns";
import { nl } from "date-fns/locale";
import { ChevronLeft, ChevronRight, CalendarDays, Loader2, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDriverRidesForWeek, groupRidesByDay } from "@/hooks/useDriverRidesForWeek";
import { ScheduleRideCard } from "./ScheduleRideCard";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface DriverScheduleViewProps {
  driverId: string;
}

const dayNames = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];

export function DriverScheduleView({ driverId }: DriverScheduleViewProps) {
  const navigate = useNavigate();
  const [currentWeekStart, setCurrentWeekStart] = useState(() => 
    startOfWeek(new Date(), { weekStartsOn: 1 })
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
  };

  const handleRideClick = (rideId: string) => {
    navigate(`/chauffeur/ride/${rideId}`);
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
          <div className="text-center min-w-[200px]">
            <p className="font-semibold">
              Week {weekNumber}
            </p>
            <p className="text-sm text-muted-foreground">
              {format(currentWeekStart, "d MMM", { locale: nl })} - {format(weekEnd, "d MMM yyyy", { locale: nl })}
            </p>
          </div>
          <Button variant="outline" size="icon" onClick={handleNextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleToday}>
            Vandaag
          </Button>
          <div className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Car className="h-4 w-4" />
            <span>{totalRidesThisWeek} ritten</span>
          </div>
        </div>
      </div>

      {/* Week Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day, index) => {
            const dateKey = day.toISOString().split("T")[0];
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
                      Geen ritten
                    </p>
                  ) : (
                    dayRides.map((ride) => (
                      <ScheduleRideCard
                        key={ride.id}
                        ride={ride}
                        onClick={() => handleRideClick(ride.id)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mobile-friendly list view for smaller screens */}
      <div className="block sm:hidden mt-4">
        <p className="text-xs text-muted-foreground mb-2">
          💡 Tip: Draai je telefoon voor een beter overzicht
        </p>
      </div>
    </div>
  );
}
