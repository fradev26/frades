import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AvailabilityGrid } from "@/components/admin/AvailabilityGrid";
import { DriverSelector } from "@/components/admin/DriverSelector";
import { useDrivers } from "@/hooks/useDrivers";
import { Clock } from "lucide-react";

const AdminAvailability = () => {
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const { data: drivers = [], isLoading: isLoadingDrivers } = useDrivers();

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Chauffeur Beschikbaarheid</h1>
          <p className="text-muted-foreground">Beheer de werkroosters van chauffeurs</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Werkroosters Beheren
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <DriverSelector
              drivers={drivers}
              selectedDriverId={selectedDriverId}
              onSelect={setSelectedDriverId}
              isLoading={isLoadingDrivers}
            />

            {selectedDriverId ? (
              <AvailabilityGrid driverId={selectedDriverId} />
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Selecteer een chauffeur om de beschikbaarheid te beheren</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminAvailability;
