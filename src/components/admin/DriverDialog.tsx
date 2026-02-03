import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Users, Trash2 } from "lucide-react";
import { useVehicles } from "@/hooks/useVehicles";
import { useInviteDriver, useUpdateDriver, useDeleteDriver, DriverWithDetails } from "@/hooks/useDrivers";

interface DriverDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver?: DriverWithDetails | null;
}

const MAX_DRIVERS_PER_VEHICLE = 5;

const DriverDialog = ({ open, onOpenChange, driver }: DriverDialogProps) => {
  const { data: vehicles } = useVehicles();
  const inviteDriver = useInviteDriver();
  const updateDriver = useUpdateDriver();
  const deleteDriver = useDeleteDriver();
  
  const isEditMode = !!driver;
  
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    licenseNumber: "",
    vehicleId: "",
    sendWelcomeEmail: true,
  });

  // Reset form when dialog opens/closes or driver changes
  useEffect(() => {
    if (open) {
      if (driver) {
        setFormData({
          fullName: driver.profile?.full_name || "",
          email: driver.profile?.email || "",
          phone: driver.profile?.phone || "",
          licenseNumber: driver.license_number || "",
          vehicleId: driver.vehicle_id || "",
          sendWelcomeEmail: false,
        });
      } else {
        setFormData({
          fullName: "",
          email: "",
          phone: "",
          licenseNumber: "",
          vehicleId: "",
          sendWelcomeEmail: true,
        });
      }
    }
  }, [open, driver]);

  // Count drivers per vehicle (excluding current driver in edit mode)
  const getDriverCountForVehicle = (vehicleId: string) => {
    if (!vehicles) return 0;
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return 0;
    
    // In edit mode, don't count the current driver
    if (isEditMode && driver?.vehicle_id === vehicleId) {
      return (vehicle.driverCount || 0) - 1;
    }
    return vehicle.driverCount || 0;
  };

  // Filter vehicles that can accept more drivers
  const availableVehicles = vehicles?.filter(v => {
    const currentCount = getDriverCountForVehicle(v.id);
    // Always show the currently assigned vehicle
    if (isEditMode && driver?.vehicle_id === v.id) return true;
    return currentCount < MAX_DRIVERS_PER_VEHICLE;
  }) || [];

  const selectedVehicleDriverCount = formData.vehicleId 
    ? getDriverCountForVehicle(formData.vehicleId) 
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isEditMode && driver) {
      // Update existing driver
      await updateDriver.mutateAsync({
        id: driver.id,
        license_number: formData.licenseNumber || null,
        vehicle_id: formData.vehicleId || null,
      });
    } else {
      // Invite new driver
      await inviteDriver.mutateAsync({
        email: formData.email,
        fullName: formData.fullName,
        phone: formData.phone || undefined,
        licenseNumber: formData.licenseNumber || undefined,
        vehicleId: formData.vehicleId || undefined,
      });
    }
    
    onOpenChange(false);
  };

  const handleDelete = async () => {
    if (!driver) return;
    await deleteDriver.mutateAsync(driver.id);
    onOpenChange(false);
  };

  const isLoading = inviteDriver.isPending || updateDriver.isPending;
  const isDeleting = deleteDriver.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Chauffeur Bewerken" : "Nieuwe Chauffeur Uitnodigen"}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEditMode && (
            <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground">
              Een uitnodiging wordt gestuurd naar het opgegeven e-mailadres. 
              De chauffeur kan via de link een wachtwoord instellen.
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="fullName">Volledige naam {!isEditMode && "*"}</Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="Jan Jansen"
              required={!isEditMode}
              disabled={isEditMode}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mailadres {!isEditMode && "*"}</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="jan@example.com"
              required={!isEditMode}
              disabled={isEditMode}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Telefoon</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+32 496 12 34 56"
              disabled={isEditMode}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="licenseNumber">Rijbewijsnummer</Label>
            <Input
              id="licenseNumber"
              value={formData.licenseNumber}
              onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
              placeholder="BE-123456789"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="vehicleId">Wagen toewijzen</Label>
            <Select
              value={formData.vehicleId || "none"}
              onValueChange={(value) => setFormData({ ...formData, vehicleId: value === "none" ? "" : value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecteer een wagen (optioneel)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Geen wagen</SelectItem>
                {availableVehicles.map((vehicle) => {
                  const driverCount = getDriverCountForVehicle(vehicle.id);
                  const isCurrentVehicle = isEditMode && driver?.vehicle_id === vehicle.id;
                  
                  return (
                    <SelectItem key={vehicle.id} value={vehicle.id}>
                      <div className="flex items-center gap-2">
                        <span>{vehicle.license_plate} - {vehicle.brand} {vehicle.model}</span>
                        <span className="text-xs text-muted-foreground">
                          ({driverCount + (isCurrentVehicle ? 1 : 0)}/{MAX_DRIVERS_PER_VEHICLE} chauffeurs)
                        </span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            
            {formData.vehicleId && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="w-3 h-3" />
                <span>
                  {selectedVehicleDriverCount + 1}/{MAX_DRIVERS_PER_VEHICLE} chauffeurs na toewijzing
                </span>
              </div>
            )}
            
            {availableVehicles.length === 0 && !isEditMode && (
              <p className="text-xs text-muted-foreground">Geen beschikbare wagens</p>
            )}
          </div>

          {formData.vehicleId && selectedVehicleDriverCount >= MAX_DRIVERS_PER_VEHICLE - 1 && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800 text-sm">
                Deze wagen heeft bijna het maximum aantal chauffeurs bereikt ({MAX_DRIVERS_PER_VEHICLE}).
              </AlertDescription>
            </Alert>
          )}

          {!isEditMode && (
            <div className="flex items-center space-x-2">
              <Checkbox
                id="sendWelcomeEmail"
                checked={formData.sendWelcomeEmail}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, sendWelcomeEmail: checked === true })
                }
              />
              <Label htmlFor="sendWelcomeEmail" className="text-sm font-normal">
                Stuur welkomstmail met login instructies
              </Label>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            {isEditMode && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button 
                    type="button" 
                    variant="destructive" 
                    className="w-full sm:w-auto sm:mr-auto"
                    disabled={isDeleting}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    {isDeleting ? "Verwijderen..." : "Verwijderen"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Chauffeur verwijderen?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Weet je zeker dat je <strong>{driver?.profile?.full_name || driver?.profile?.email}</strong> wilt verwijderen? 
                      Deze actie kan niet ongedaan worden gemaakt. De chauffeur kan niet meer inloggen en verliest toegang tot de app.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuleren</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Verwijderen
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <div className="flex gap-2 w-full sm:w-auto">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Annuleren
              </Button>
              <Button type="submit" variant="taxi" disabled={isLoading}>
                {isLoading ? "Bezig..." : isEditMode ? "Opslaan" : "Uitnodiging Versturen"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DriverDialog;
