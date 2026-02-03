import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useVehicles } from "@/hooks/useVehicles";
import { useInviteDriver } from "@/hooks/useDrivers";

interface DriverDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DriverDialog = ({ open, onOpenChange }: DriverDialogProps) => {
  const { data: vehicles } = useVehicles();
  const inviteDriver = useInviteDriver();
  
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    licenseNumber: "",
    vehicleId: "",
    sendWelcomeEmail: true,
  });

  const availableVehicles = vehicles?.filter(v => !v.driver) || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    await inviteDriver.mutateAsync({
      email: formData.email,
      fullName: formData.fullName,
      phone: formData.phone || undefined,
      licenseNumber: formData.licenseNumber || undefined,
      vehicleId: formData.vehicleId || undefined,
    });
    
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      licenseNumber: "",
      vehicleId: "",
      sendWelcomeEmail: true,
    });
    
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nieuwe Chauffeur Uitnodigen</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground">
            Een uitnodiging wordt gestuurd naar het opgegeven e-mailadres. 
            De chauffeur kan via de link een wachtwoord instellen.
          </div>

          <div className="space-y-2">
            <Label htmlFor="fullName">Volledige naam *</Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="Jan Jansen"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mailadres *</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="jan@example.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Telefoon</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+32 496 12 34 56"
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
              value={formData.vehicleId}
              onValueChange={(value) => setFormData({ ...formData, vehicleId: value === "none" ? "" : value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecteer een wagen (optioneel)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Geen wagen</SelectItem>
                {availableVehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>
                    {vehicle.license_plate} - {vehicle.brand} {vehicle.model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableVehicles.length === 0 && (
              <p className="text-xs text-muted-foreground">Geen beschikbare wagens</p>
            )}
          </div>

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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuleren
            </Button>
            <Button type="submit" variant="taxi" disabled={inviteDriver.isPending}>
              {inviteDriver.isPending ? "Bezig..." : "Uitnodiging Versturen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DriverDialog;
