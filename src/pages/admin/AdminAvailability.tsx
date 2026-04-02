import { useState, useCallback, useMemo } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VehicleAvailabilityGrid } from "@/components/admin/VehicleAvailabilityGrid";
import { VehicleSelector } from "@/components/admin/VehicleSelector";
import { WeeklyOverviewTable } from "@/components/admin/availability/WeeklyOverviewTable";
import { SuggestionPanel } from "@/components/admin/availability/SuggestionPanel";
import { QuickActions } from "@/components/admin/availability/QuickActions";
import { useVehicles } from "@/hooks/useVehicles";
import { Clock, BarChart3 } from "lucide-react";
import { DriverWithAvailability } from "@/hooks/useVehicleAvailability";
import { GridState, analyzeDriverGrid } from "@/lib/shiftDetection";
import { useEffect } from "react";

const STORAGE_KEY = "lastViewedVehicleId";

const AdminAvailability = () => {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const { data: vehicles = [], isLoading: isLoadingVehicles } = useVehicles();

  // Track grids and drivers from the grid component
  const [currentGrids, setCurrentGrids] = useState<Record<string, GridState>>({});
  const [currentDrivers, setCurrentDrivers] = useState<DriverWithAvailability[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);

  useEffect(() => {
    if (vehicles.length > 0 && !selectedVehicleId) {
      const lastViewed = localStorage.getItem(STORAGE_KEY);
      const validVehicle = vehicles.find((v) => v.id === lastViewed);
      setSelectedVehicleId(validVehicle?.id || vehicles[0].id);
    }
  }, [vehicles, selectedVehicleId]);

  const handleSelectVehicle = (vehicleId: string | null) => {
    setSelectedVehicleId(vehicleId);
    if (vehicleId) localStorage.setItem(STORAGE_KEY, vehicleId);
  };

  const handleGridsChange = useCallback((grids: Record<string, GridState>, drivers: DriverWithAvailability[]) => {
    setCurrentGrids(grids);
    setCurrentDrivers(drivers);
  }, []);

  // Build driver info for overview table and suggestion panel
  const driverInfos = useMemo(() => {
    return currentDrivers.map((d) => ({
      driverId: d.driverId,
      driverName: d.driverName || d.driverEmail,
      grid: currentGrids[d.driverId] || {},
    }));
  }, [currentDrivers, currentGrids]);

  // Count total conflicts across all drivers
  const conflictCount = useMemo(() => {
    return driverInfos.reduce((sum, d) => {
      const stats = analyzeDriverGrid(d.grid);
      return sum + stats.warnings.length;
    }, 0);
  }, [driverInfos]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header with quick actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Wagen Beschikbaarheid</h1>
            <p className="text-muted-foreground">Beheer de werkroosters per wagen — intelligent planningsoverzicht</p>
          </div>
          {currentDrivers.length > 0 && (
            <QuickActions
              onDetectConflicts={() => {
                // Scroll to suggestion panel
                document.getElementById("suggestions-panel")?.scrollIntoView({ behavior: "smooth" });
              }}
              conflictCount={conflictCount}
            />
          )}
        </div>

        {/* Main grid card */}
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
              <VehicleAvailabilityGrid
                vehicleId={selectedVehicleId}
                onGridsChange={handleGridsChange}
              />
            )}
          </CardContent>
        </Card>

        {/* Weekly overview + suggestions */}
        {driverInfos.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Overview table */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4" />
                  Weekoverzicht
                </CardTitle>
              </CardHeader>
              <CardContent>
                <WeeklyOverviewTable
                  drivers={driverInfos}
                  selectedDriverId={selectedDriverId}
                  onSelectDriver={setSelectedDriverId}
                />
              </CardContent>
            </Card>

            {/* Suggestions panel */}
            <Card id="suggestions-panel">
              <CardHeader>
                <CardTitle className="text-base">Suggesties</CardTitle>
              </CardHeader>
              <CardContent>
                <SuggestionPanel drivers={driverInfos} />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminAvailability;
