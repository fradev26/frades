import { useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, MoreVertical } from "lucide-react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRidesByDate } from "@/hooks/useRidesAdmin";

export default function AdminCalendar() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { data: todayRides } = useRidesByDate(format(selectedDate, "yyyy-MM-dd"));

  const getWeekDates = () => {
    const start = new Date(selectedDate);
    start.setDate(start.getDate() - start.getDay() + 1);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  };
  
  const weekDates = getWeekDates();
  const calendarDays = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Kalender</h1>
          <p className="text-muted-foreground">Rittenplanning en weekoverzicht</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Rittenplanning - {format(selectedDate, "MMMM yyyy", { locale: nl })}</CardTitle>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setSelectedDate(d => { 
                    const n = new Date(d); 
                    n.setDate(n.getDate() - 7); 
                    return n; 
                  })}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm text-muted-foreground">Week {format(selectedDate, "w")}</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setSelectedDate(d => { 
                    const n = new Date(d); 
                    n.setDate(n.getDate() + 7); 
                    return n; 
                  })}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 mb-4">
              {calendarDays.map((day, i) => (
                <button
                  key={day}
                  onClick={() => setSelectedDate(weekDates[i])}
                  className={`p-3 rounded-lg text-center transition-all ${
                    format(selectedDate, "yyyy-MM-dd") === format(weekDates[i], "yyyy-MM-dd")
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary hover:bg-secondary/80"
                  }`}
                >
                  <p className="text-xs opacity-70">{day}</p>
                  <p className="text-lg font-bold">{weekDates[i].getDate()}</p>
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {todayRides?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Geen ritten gepland voor deze dag
                </div>
              ) : (
                todayRides?.map((ride) => (
                  <div key={ride.id} className="flex items-center gap-4 p-4 bg-secondary rounded-lg">
                    <div className="w-16 text-center">
                      <p className="text-lg font-bold text-primary">
                        {format(new Date(ride.pickup_time), "HH:mm")}
                      </p>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline">{ride.vehicle?.license_plate || "Geen wagen"}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {ride.driver?.profile?.full_name || "Niet toegewezen"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="w-3 h-3 text-green-500" />
                        <span className="text-muted-foreground truncate">{ride.pickup_location}</span>
                        <span>→</span>
                        <MapPin className="w-3 h-3 text-primary" />
                        <span className="text-muted-foreground truncate">{ride.dropoff_location}</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
