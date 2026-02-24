import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, MapPin, MoreVertical, AlertTriangle, Loader2, Car, List, Map, GanttChart } from "lucide-react";
import { format, addMinutes } from "date-fns";
import { nl } from "date-fns/locale";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useRidesByDate, RideWithDetails } from "@/hooks/useRidesAdmin";
import { useConflictDetection, type ConflictResult } from "@/hooks/useConflictDetection";
import { ConflictWarning, TravelTimeIndicator } from "@/components/admin/ConflictWarning";
import { AssignVehicleDialog } from "@/components/admin/AssignVehicleDialog";
import { useVehicles } from "@/hooks/useVehicles";
import { DayPlanningMap } from "@/components/admin/DayPlanningMap";
import { VehicleTimelineView } from "@/components/admin/VehicleTimelineView";

export default function AdminCalendar() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedRideId, setSelectedRideId] = useState<string | null>(null);
  const [selectedRideVehicleId, setSelectedRideVehicleId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "map" | "timeline">("list");
  
  const { data: todayRides, isLoading: isLoadingRides } = useRidesByDate(format(selectedDate, "yyyy-MM-dd"));
  const { data: vehicles } = useVehicles();
  const { conflicts, activeConflicts, isLoading: isCheckingConflicts, detectConflicts, getConflictForRide } = useConflictDetection();

  // Check for conflicts when rides change
  useEffect(() => {
    if (todayRides && todayRides.length > 1) {
      const ridesForConflict = todayRides.map(ride => ({
        id: ride.id,
        pickup_time: ride.pickup_time,
        estimated_duration_minutes: ride.estimated_duration_minutes,
        pickup_lat: ride.pickup_lat,
        pickup_lng: ride.pickup_lng,
        dropoff_lat: ride.dropoff_lat,
        dropoff_lng: ride.dropoff_lng,
        pickup_location: ride.pickup_location,
        dropoff_location: ride.dropoff_location,
        vehicle_id: ride.vehicle_id,
      }));
      detectConflicts(ridesForConflict);
    }
  }, [todayRides, detectConflicts]);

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

  const handleOpenAssignDialog = (ride: RideWithDetails) => {
    setSelectedRideId(ride.id);
    setSelectedRideVehicleId(ride.vehicle_id || null);
    setAssignDialogOpen(true);
  };

  const getDriversForVehicle = (vehicleId: string | null) => {
    if (!vehicleId || !vehicles) return [];
    const vehicle = vehicles.find(v => v.id === vehicleId);
    return vehicle?.drivers || [];
  };

  // Get travel time info for a ride (even when no conflict)
  const getTravelInfo = (rideId: string) => {
    return conflicts.find(c => c.rideBId === rideId);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Kalender</h1>
            <p className="text-muted-foreground">Rittenplanning en weekoverzicht</p>
          </div>
          <div className="flex items-center gap-2">
            {activeConflicts.length > 0 && (
              <Badge variant="destructive" className="gap-1">
                <AlertTriangle className="w-3 h-3" />
                {activeConflicts.length} conflict{activeConflicts.length !== 1 && "en"}
              </Badge>
            )}
          </div>
        </div>

        {/* Week selector */}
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

            {/* View mode toggle */}
            <div className="flex justify-end mb-4">
              <div className="flex border border-border rounded-lg overflow-hidden">
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none gap-1"
                  onClick={() => setViewMode("list")}
                >
                  <List className="w-4 h-4" />
                  Lijst
                </Button>
                <Button
                  variant={viewMode === "map" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none gap-1"
                  onClick={() => setViewMode("map")}
                >
                  <Map className="w-4 h-4" />
                  Kaart
                </Button>
                <Button
                  variant={viewMode === "timeline" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-none gap-1"
                  onClick={() => setViewMode("timeline")}
                >
                  <GanttChart className="w-4 h-4" />
                  Tijdlijn
                </Button>
              </div>
            </div>

            {viewMode === "timeline" ? (
              <VehicleTimelineView
                rides={todayRides || []}
                vehicles={vehicles || []}
                onRideClick={handleOpenAssignDialog}
              />
            ) : viewMode === "map" ? (
              <div className="h-[500px]">
                <DayPlanningMap rides={todayRides || []} isLoading={isLoadingRides} />
              </div>
            ) : isLoadingRides ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Laden...
              </div>
            ) : (
              <div className="space-y-3">
                {todayRides?.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Geen ritten gepland voor deze dag
                  </div>
                ) : (
                  todayRides?.map((ride, index) => {
                    const conflict = getConflictForRide(ride.id);
                    const travelInfo = getTravelInfo(ride.id);
                    const previousRide = index > 0 ? todayRides[index - 1] : null;
                    
                    return (
                      <div key={ride.id} className="space-y-2">
                        {/* Travel time indicator between rides - always show when available */}
                        {previousRide && travelInfo && travelInfo.travelTimeWithTraffic > 0 && (
                          <TravelTimeIndicator
                            fromLocation={previousRide.dropoff_location || "Vorige bestemming"}
                            toLocation={ride.pickup_location}
                            durationMinutes={travelInfo.travelTimeWithTraffic + travelInfo.bufferMinutes}
                            isEstimate={travelInfo.isEstimate}
                            isRushHour={travelInfo.isRushHour}
                          />
                        )}

                        {/* Conflict warning */}
                        {conflict && <ConflictWarning conflict={conflict} />}

                        {/* Ride card */}
                        <div className={`flex items-center gap-4 p-4 rounded-lg ${
                          conflict ? "bg-destructive/5 border border-destructive/20" : "bg-secondary"
                        }`}>
                          <div className="w-16 text-center">
                            <p className={`text-lg font-bold ${conflict ? "text-destructive" : "text-primary"}`}>
                              {format(new Date(ride.pickup_time), "HH:mm")}
                            </p>
                            {ride.estimated_duration_minutes && (
                              <p className="text-xs text-muted-foreground">
                                ~{ride.estimated_duration_minutes}min
                              </p>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <Badge 
                                variant={ride.vehicle_id ? "outline" : "secondary"}
                                className={!ride.vehicle_id ? "border-yellow-200 bg-yellow-50 text-yellow-700" : ""}
                              >
                                <Car className="w-3 h-3 mr-1" />
                                {ride.vehicle?.license_plate || "Geen wagen"}
                              </Badge>
                              {ride.vehicle_id && (
                                <span className="text-sm text-muted-foreground truncate">
                                  {(() => {
                                    const drivers = getDriversForVehicle(ride.vehicle_id);
                                    if (drivers.length === 0) return "Geen chauffeur";
                                    if (drivers.length === 1) return drivers[0].profile?.full_name || "Chauffeur";
                                    return `${drivers.length} chauffeurs`;
                                  })()}
                                </span>
                              )}
                              {conflict && (
                                <ConflictWarning conflict={conflict} compact />
                              )}
                              {/* Show gap time when no conflict but travel info exists */}
                              {!conflict && travelInfo && travelInfo.gapMinutes > 0 && (
                                <Badge variant="outline" className="text-xs text-green-600 border-green-200">
                                  +{travelInfo.gapMinutes}min marge
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="w-3 h-3 text-green-500 shrink-0" />
                              <span className="text-muted-foreground truncate">{ride.pickup_location}</span>
                              <span className="shrink-0">→</span>
                              <MapPin className="w-3 h-3 text-primary shrink-0" />
                              <span className="text-muted-foreground truncate">{ride.dropoff_location}</span>
                            </div>
                            {ride.estimated_distance_km && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {ride.estimated_distance_km} km
                              </p>
                            )}
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleOpenAssignDialog(ride)}
                            title="Wagen toewijzen"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {isCheckingConflicts && todayRides && todayRides.length > 1 && (
              <div className="flex items-center justify-center py-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Reistijden berekenen...
              </div>
            )}
          </CardContent>
        </Card>

        <AssignVehicleDialog
          open={assignDialogOpen}
          onOpenChange={setAssignDialogOpen}
          rideId={selectedRideId}
          currentVehicleId={selectedRideVehicleId}
        />
      </div>
    </AdminLayout>
  );
}
