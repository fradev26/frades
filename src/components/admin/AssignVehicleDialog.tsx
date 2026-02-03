import { useState, useEffect } from "react";
import { Car, Users, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useVehicles, VehicleWithDriver } from "@/hooks/useVehicles";
import { useUpdateRide } from "@/hooks/useRidesAdmin";

interface AssignVehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rideId: string | null;
  currentVehicleId?: string | null;
}

export function AssignVehicleDialog({
  open,
  onOpenChange,
  rideId,
  currentVehicleId,
}: AssignVehicleDialogProps) {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(currentVehicleId || "");
  const { data: vehicles, isLoading: isLoadingVehicles } = useVehicles();
  const updateRide = useUpdateRide();

  useEffect(() => {
    if (open && currentVehicleId) {
      setSelectedVehicleId(currentVehicleId);
    } else if (open) {
      setSelectedVehicleId("");
    }
  }, [open, currentVehicleId]);

  const selectedVehicle = vehicles?.find(v => v.id === selectedVehicleId);
  const linkedDrivers = selectedVehicle?.drivers || [];
  const hasDrivers = linkedDrivers.length > 0;

  const handleAssign = async () => {
    if (!rideId || !selectedVehicleId) return;

    await updateRide.mutateAsync({
      id: rideId,
      vehicle_id: selectedVehicleId,
    });

    onOpenChange(false);
  };

  const availableVehicles = vehicles?.filter(v => 
    v.status === "available" || v.status === "in_use" || v.id === currentVehicleId
  ) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Car className="w-5 h-5" />
            Wagen Toewijzen
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="vehicle">Wagen *</Label>
            <Select
              value={selectedVehicleId}
              onValueChange={setSelectedVehicleId}
              disabled={isLoadingVehicles}
            >
              <SelectTrigger id="vehicle">
                <SelectValue placeholder="Selecteer een wagen" />
              </SelectTrigger>
              <SelectContent>
                {availableVehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>
                    <span className="flex items-center gap-2">
                      <Car className="w-4 h-4" />
                      {vehicle.license_plate} - {vehicle.brand} {vehicle.model}
                      {vehicle.drivers && vehicle.drivers.length > 0 && (
                        <span className="text-muted-foreground text-xs">
                          ({vehicle.drivers.length} chauffeur{vehicle.drivers.length !== 1 ? "s" : ""})
                        </span>
                      )}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Show linked drivers info */}
          {selectedVehicleId && (
            <div className="space-y-2">
              <Label>Chauffeurs (automatisch gekoppeld)</Label>
              <div className="flex items-center gap-3 p-3 bg-secondary rounded-lg">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  {hasDrivers ? (
                    <>
                      <p className="font-medium">
                        {linkedDrivers.map(d => d.profile?.full_name || d.profile?.email).join(", ")}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {linkedDrivers.length === 1 
                          ? "Deze chauffeur ziet de rit automatisch in zijn app"
                          : `${linkedDrivers.length} chauffeurs zien de rit in hun app`
                        }
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-medium text-yellow-600">Geen chauffeur gekoppeld</p>
                      <p className="text-sm text-muted-foreground">
                        Deze wagen heeft nog geen chauffeur toegewezen
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Warning if no drivers */}
          {selectedVehicleId && !hasDrivers && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                Let op: Deze wagen heeft geen chauffeur toegewezen. De rit zal niet zichtbaar zijn voor een chauffeur totdat er een chauffeur aan deze wagen is gekoppeld.
              </AlertDescription>
            </Alert>
          )}

          {/* Info about the flow */}
          {selectedVehicleId && hasDrivers && (
            <Alert className="border-primary/20 bg-primary/5">
              <Car className="h-4 w-4 text-primary" />
              <AlertDescription className="text-foreground">
                {linkedDrivers.length === 1 
                  ? "De gekoppelde chauffeur krijgt deze rit automatisch in zijn app te zien."
                  : `Alle ${linkedDrivers.length} gekoppelde chauffeurs krijgen deze rit in hun app te zien.`
                }
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuleren
          </Button>
          <Button
            variant="taxi"
            onClick={handleAssign}
            disabled={!selectedVehicleId || updateRide.isPending}
          >
            {updateRide.isPending ? "Bezig..." : "Toewijzen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}