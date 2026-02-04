import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { VehicleWithDriver } from "@/hooks/useVehicles";
import { Car } from "lucide-react";

interface VehicleSelectorProps {
  vehicles: VehicleWithDriver[];
  selectedVehicleId: string | null;
  onSelect: (vehicleId: string | null) => void;
  isLoading: boolean;
}

export const VehicleSelector = ({
  vehicles,
  selectedVehicleId,
  onSelect,
  isLoading,
}: VehicleSelectorProps) => {
  if (isLoading) {
    return <Skeleton className="h-10 w-full max-w-xs" />;
  }

  return (
    <div className="flex items-center gap-3">
      <Car className="h-5 w-5 text-muted-foreground" />
      <Select
        value={selectedVehicleId || ""}
        onValueChange={(value) => onSelect(value || null)}
      >
        <SelectTrigger className="w-full max-w-xs">
          <SelectValue placeholder="Selecteer een wagen..." />
        </SelectTrigger>
        <SelectContent>
          {vehicles.map((vehicle) => (
            <SelectItem key={vehicle.id} value={vehicle.id}>
              <div className="flex items-center gap-2">
                <span className="font-medium">{vehicle.license_plate}</span>
                <span className="text-muted-foreground">
                  - {vehicle.brand} {vehicle.model}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({vehicle.driverCount} chauffeur{vehicle.driverCount !== 1 ? "s" : ""})
                </span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
