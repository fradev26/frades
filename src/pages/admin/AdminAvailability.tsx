import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VehicleAvailabilityGrid } from "@/components/admin/VehicleAvailabilityGrid";
import { VehicleSelector } from "@/components/admin/VehicleSelector";
import { useVehicles } from "@/hooks/useVehicles";
import { Clock } from "lucide-react";

const STORAGE_KEY = "lastViewedVehicleId";

const AdminAvailability = () => {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const { data: vehicles = [], isLoading: isLoadingVehicles } = useVehicles();

  // Auto-select last viewed vehicle or first available
  useEffect(() => {
    if (vehicles.length > 0 && !selectedVehicleId) {
      const lastViewed = localStorage.getItem(STORAGE_KEY);
      const validVehicle = vehicles.find((v) => v.id === lastViewed);
      setSelectedVehicleId(validVehicle?.id || vehicles[0].id);
    }
  }, [vehicles, selectedVehicleId]);

  // Save selection to localStorage
  const handleSelectVehicle = (vehicleId: string | null) => {
    setSelectedVehicleId(vehicleId);
    if (vehicleId) {
      localStorage.setItem(STORAGE_KEY, vehicleId);
    }
  };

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
              onSelect={handleSelectVehicle}
              isLoading={isLoadingVehicles}
            />

            {selectedVehicleId && (
              <VehicleAvailabilityGrid vehicleId={selectedVehicleId} />
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminAvailability;
