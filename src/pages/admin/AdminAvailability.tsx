import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VehicleAvailabilityGrid } from "@/components/admin/VehicleAvailabilityGrid";
import { VehicleSelector } from "@/components/admin/VehicleSelector";
import { useVehicles } from "@/hooks/useVehicles";
import { Car, Clock } from "lucide-react";

const AdminAvailability = () => {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const { data: vehicles = [], isLoading: isLoadingVehicles } = useVehicles();

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Wagen Beschikbaarheid</h1>
          <p className="text-muted-foreground">Beheer de werkroosters per wagen (voor alle toegewezen chauffeurs)</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Werkroosters Beheren
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <VehicleSelector
              vehicles={vehicles}
              selectedVehicleId={selectedVehicleId}
              onSelect={setSelectedVehicleId}
              isLoading={isLoadingVehicles}
            />

            {selectedVehicleId ? (
              <VehicleAvailabilityGrid vehicleId={selectedVehicleId} />
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Car className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Selecteer een wagen om de beschikbaarheid te beheren</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminAvailability;
