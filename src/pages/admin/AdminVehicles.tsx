import { useState } from "react";
import { Car, Plus, MoreVertical } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import VehicleDialog from "@/components/admin/VehicleDialog";
import { useVehicles, Vehicle } from "@/hooks/useVehicles";

export default function AdminVehicles() {
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const { data: vehicles, isLoading } = useVehicles();

  const statusColors: Record<string, string> = {
    available: "bg-green-100 text-green-700 border-green-200",
    in_use: "bg-blue-100 text-blue-700 border-blue-200",
    maintenance: "bg-yellow-100 text-yellow-700 border-yellow-200",
    offline: "bg-gray-100 text-gray-600 border-gray-200",
  };

  const handleEditVehicle = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setVehicleDialogOpen(true);
  };

  const handleAddVehicle = () => {
    setSelectedVehicle(null);
    setVehicleDialogOpen(true);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Wagens</h1>
            <p className="text-muted-foreground">Beheer uw wagenpark</p>
          </div>
          <Button variant="taxi" onClick={handleAddVehicle}>
            <Plus className="w-4 h-4 mr-2" />
            Wagen Toevoegen
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Wagenpark</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
              </div>
            ) : vehicles?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Geen voertuigen. Voeg er een toe om te beginnen.
              </div>
            ) : (
              <div className="space-y-3">
                {vehicles?.map(vehicle => (
                  <div key={vehicle.id} className="flex items-center gap-4 p-4 bg-secondary rounded-lg">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Car className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{vehicle.brand} {vehicle.model}</p>
                      <p className="text-sm text-muted-foreground">{vehicle.license_plate}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={statusColors[vehicle.status]}>
                        {vehicle.status === "available" ? "Beschikbaar" : 
                         vehicle.status === "in_use" ? "In gebruik" : 
                         vehicle.status === "maintenance" ? "Onderhoud" : "Offline"}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {vehicle.driver?.profile?.full_name || "Geen chauffeur"}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleEditVehicle(vehicle)}>
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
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
