import { useState } from "react";
import { Car, Plus, MoreVertical, User, Calendar, AlertTriangle, Users } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import VehicleLocationMap from "@/components/admin/VehicleLocationMap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import VehicleDialog from "@/components/admin/VehicleDialog";
import { useVehicles, Vehicle, VehicleWithDriver } from "@/hooks/useVehicles";
import { useRidesAdmin } from "@/hooks/useRidesAdmin";
import { startOfDay, endOfDay } from "date-fns";

const MAX_DRIVERS_PER_VEHICLE = 5;

export default function AdminVehicles() {
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleWithDriver | null>(null);
  const { data: vehicles, isLoading } = useVehicles();
  
  // Get today's rides to show per vehicle
  const today = new Date();
  const { data: todayRides } = useRidesAdmin({
    startDate: startOfDay(today).toISOString(),
    endDate: endOfDay(today).toISOString(),
  });

  const statusColors: Record<string, string> = {
    available: "bg-green-100 text-green-700 border-green-200",
    in_use: "bg-blue-100 text-blue-700 border-blue-200",
    maintenance: "bg-yellow-100 text-yellow-700 border-yellow-200",
    offline: "bg-gray-100 text-gray-600 border-gray-200",
  };

  const handleEditVehicle = (vehicle: VehicleWithDriver) => {
    setSelectedVehicle(vehicle);
    setVehicleDialogOpen(true);
  };

  const handleAddVehicle = () => {
    setSelectedVehicle(null);
    setVehicleDialogOpen(true);
  };

  // Count rides per vehicle for today
  const getRidesForVehicle = (vehicleId: string) => {
    return todayRides?.filter(r => r.vehicle_id === vehicleId) || [];
  };

  // Count vehicles without drivers
  const vehiclesWithoutDriver = vehicles?.filter(v => !v.drivers || v.drivers.length === 0) || [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Wagens</h1>
            <p className="text-muted-foreground">Beheer uw wagenpark en chauffeurkoppelingen</p>
          </div>
          <Button variant="taxi" onClick={handleAddVehicle}>
            <Plus className="w-4 h-4 mr-2" />
            Wagen Toevoegen
          </Button>
        </div>

        {/* Warning for vehicles without drivers */}
        {vehiclesWithoutDriver.length > 0 && (
          <Alert className="border-yellow-200 bg-yellow-50">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              {vehiclesWithoutDriver.length} wagen{vehiclesWithoutDriver.length !== 1 ? "s" : ""} zonder gekoppelde chauffeur. 
              Ritten op deze wagens zijn niet zichtbaar voor chauffeurs.
            </AlertDescription>
          </Alert>
        )}

        <VehicleLocationMap />

        <Card>
          <CardHeader>
            <CardTitle>Wagenpark</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full" />)}
              </div>
            ) : vehicles?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Geen voertuigen. Voeg er een toe om te beginnen.
              </div>
            ) : (
              <div className="space-y-4">
                {vehicles?.map(vehicle => {
                  const vehicleRides = getRidesForVehicle(vehicle.id);
                  const hasDrivers = vehicle.drivers && vehicle.drivers.length > 0;
                  const driverCount = vehicle.driverCount || 0;
                  
                  return (
                    <div 
                      key={vehicle.id} 
                      className={`p-4 rounded-lg border ${
                        !hasDrivers 
                          ? "border-yellow-200 bg-yellow-50/50" 
                          : "border-border bg-secondary"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        {/* Vehicle Icon */}
                        <div className={`w-14 h-14 rounded-lg flex items-center justify-center ${
                          hasDrivers ? "bg-primary/10" : "bg-yellow-100"
                        }`}>
                          <Car className={`w-7 h-7 ${hasDrivers ? "text-primary" : "text-yellow-600"}`} />
                        </div>
                        
                        {/* Vehicle Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-lg">{vehicle.brand} {vehicle.model}</p>
                            <Badge className={statusColors[vehicle.status]}>
                              {vehicle.status === "available" ? "Beschikbaar" : 
                               vehicle.status === "in_use" ? "In gebruik" : 
                               vehicle.status === "maintenance" ? "Onderhoud" : "Offline"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            Kenteken: <span className="font-medium">{vehicle.license_plate}</span>
                            {vehicle.color && ` • ${vehicle.color}`}
                            {` • ${vehicle.seats} stoelen`}
                          </p>
                          
                          {/* Drivers Card */}
                          <div className={`p-3 rounded-lg ${
                            hasDrivers ? "bg-background border border-border" : "bg-yellow-100/50 border border-yellow-200"
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                hasDrivers ? "bg-primary/10" : "bg-yellow-200"
                              }`}>
                                <Users className={`w-5 h-5 ${hasDrivers ? "text-primary" : "text-yellow-700"}`} />
                              </div>
                              <div className="flex-1">
                                {hasDrivers ? (
                                  <>
                                    <p className="font-medium">
                                      {vehicle.drivers?.map(d => d.profile?.full_name || d.profile?.email).join(", ")}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {driverCount}/{MAX_DRIVERS_PER_VEHICLE} chauffeurs gekoppeld
                                    </p>
                                  </>
                                ) : (
                                  <>
                                    <p className="font-medium text-yellow-700">Geen chauffeur gekoppeld</p>
                                    <p className="text-xs text-yellow-600">Ritten zijn niet zichtbaar</p>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Right side - Rides count & actions */}
                        <div className="text-right space-y-2">
                          <div className="flex items-center gap-1 text-sm text-muted-foreground justify-end">
                            <Calendar className="w-4 h-4" />
                            <span>{vehicleRides.length} ritten vandaag</span>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleEditVehicle(vehicle)}>
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <VehicleDialog 
          open={vehicleDialogOpen} 
          onOpenChange={setVehicleDialogOpen}
          vehicle={selectedVehicle}
        />
      </div>
    </AdminLayout>
  );
}