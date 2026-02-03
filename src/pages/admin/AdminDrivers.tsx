import { useState } from "react";
import { Users, Plus, Car, AlertTriangle, Calendar, Star, Pencil } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DriverDialog from "@/components/admin/DriverDialog";
import { useDrivers, DriverWithDetails } from "@/hooks/useDrivers";
import { useRidesAdmin } from "@/hooks/useRidesAdmin";
import { startOfDay, endOfDay } from "date-fns";

export default function AdminDrivers() {
  const [driverDialogOpen, setDriverDialogOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<DriverWithDetails | null>(null);
  const { data: drivers, isLoading } = useDrivers();
  
  // Get today's rides to show per driver's vehicle
  const today = new Date();
  const { data: todayRides } = useRidesAdmin({
    startDate: startOfDay(today).toISOString(),
    endDate: endOfDay(today).toISOString(),
  });

  const statusColors: Record<string, string> = {
    online: "bg-green-100 text-green-700 border-green-200",
    offline: "bg-gray-100 text-gray-600 border-gray-200",
    on_ride: "bg-blue-100 text-blue-700 border-blue-200",
    break: "bg-yellow-100 text-yellow-700 border-yellow-200",
  };

  // Get rides for a driver's vehicle
  const getRidesForDriver = (driver: DriverWithDetails) => {
    if (!driver.vehicle_id) return [];
    return todayRides?.filter(r => r.vehicle_id === driver.vehicle_id) || [];
  };

  // Count drivers without vehicles
  const driversWithoutVehicle = drivers?.filter(d => !d.vehicle_id) || [];

  const handleAddDriver = () => {
    setSelectedDriver(null);
    setDriverDialogOpen(true);
  };

  const handleEditDriver = (driver: DriverWithDetails) => {
    setSelectedDriver(driver);
    setDriverDialogOpen(true);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Chauffeurs</h1>
            <p className="text-muted-foreground">Beheer uw chauffeurs en wagenkoppelingen</p>
          </div>
          <Button variant="taxi" onClick={handleAddDriver}>
            <Plus className="w-4 h-4 mr-2" />
            Chauffeur Toevoegen
          </Button>
        </div>

        {/* Warning for drivers without vehicles */}
        {driversWithoutVehicle.length > 0 && (
          <Alert className="border-yellow-200 bg-yellow-50">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              {driversWithoutVehicle.length} chauffeur{driversWithoutVehicle.length !== 1 ? "s" : ""} zonder gekoppelde wagen. 
              Deze chauffeurs kunnen geen ritten ontvangen.
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Chauffeurs</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full" />)}
              </div>
            ) : drivers?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Geen chauffeurs. Nodig er een uit om te beginnen.
              </div>
            ) : (
              <div className="space-y-4">
                {drivers?.map(driver => {
                  const driverRides = getRidesForDriver(driver);
                  const hasVehicle = !!driver.vehicle_id && !!driver.vehicle;
                  
                  return (
                    <div 
                      key={driver.id} 
                      className={`p-4 rounded-lg border ${
                        !hasVehicle 
                          ? "border-yellow-200 bg-yellow-50/50" 
                          : "border-border bg-secondary"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        {/* Driver Icon */}
                        <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                          hasVehicle ? "bg-primary/10" : "bg-yellow-100"
                        }`}>
                          <Users className={`w-7 h-7 ${hasVehicle ? "text-primary" : "text-yellow-600"}`} />
                        </div>
                        
                        {/* Driver Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-lg">{driver.profile?.full_name || driver.profile?.email}</p>
                            <Badge className={statusColors[driver.status]}>
                              {driver.status === "online" ? "Online" : 
                               driver.status === "on_ride" ? "Onderweg" : 
                               driver.status === "break" ? "Pauze" : "Offline"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                            <span>{driver.total_rides || 0} ritten totaal</span>
                            <span className="flex items-center gap-1">
                              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                              {driver.rating?.toFixed(1) || "5.0"}
                            </span>
                            {driver.profile?.phone && <span>{driver.profile.phone}</span>}
                          </div>
                          
                          {/* Vehicle Card */}
                          <div className={`p-3 rounded-lg ${
                            hasVehicle ? "bg-background border border-border" : "bg-yellow-100/50 border border-yellow-200"
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                hasVehicle ? "bg-primary/10" : "bg-yellow-200"
                              }`}>
                                <Car className={`w-5 h-5 ${hasVehicle ? "text-primary" : "text-yellow-700"}`} />
                              </div>
                              <div className="flex-1">
                                {hasVehicle ? (
                                  <>
                                    <p className="font-medium">
                                      {driver.vehicle?.license_plate} - {driver.vehicle?.brand} {driver.vehicle?.model}
                                    </p>
                                    <p className="text-xs text-muted-foreground">Toegewezen wagen</p>
                                  </>
                                ) : (
                                  <>
                                    <p className="font-medium text-yellow-700">Geen wagen toegewezen</p>
                                    <p className="text-xs text-yellow-600">Kan geen ritten ontvangen</p>
                                  </>
                                )}
                              </div>
                              {hasVehicle && (
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                  <Calendar className="w-4 h-4" />
                                  <span>{driverRides.length} ritten vandaag</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Edit Button */}
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleEditDriver(driver)}
                        >
                          <Pencil className="w-4 h-4 mr-1" />
                          Bewerken
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <DriverDialog 
          open={driverDialogOpen} 
          onOpenChange={setDriverDialogOpen}
          driver={selectedDriver}
        />
      </div>
    </AdminLayout>
  );
}