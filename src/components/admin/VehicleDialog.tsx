import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateVehicle, useUpdateVehicle, Vehicle } from "@/hooks/useVehicles";

interface VehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle?: Vehicle | null;
}

const VehicleDialog = ({ open, onOpenChange, vehicle }: VehicleDialogProps) => {
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  
  const [formData, setFormData] = useState({
    brand: "",
    model: "",
    license_plate: "",
    color: "",
    seats: 4,
    home_base: "",
    image_url: "",
    status: "available" as "available" | "in_use" | "maintenance" | "offline",
  });

  useEffect(() => {
    if (vehicle) {
      setFormData({
        brand: vehicle.brand || "",
        model: vehicle.model,
        license_plate: vehicle.license_plate,
        color: vehicle.color || "",
        seats: vehicle.seats,
        home_base: vehicle.home_base || "",
        image_url: vehicle.image_url || "",
        status: vehicle.status,
      });
    } else {
      setFormData({
        brand: "",
        model: "",
        license_plate: "",
        color: "",
        seats: 4,
        home_base: "",
        image_url: "",
        status: "available",
      });
    }
  }, [vehicle, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (vehicle) {
      await updateVehicle.mutateAsync({ id: vehicle.id, ...formData });
    } else {
      await createVehicle.mutateAsync(formData);
    }
    
    onOpenChange(false);
  };

  const isLoading = createVehicle.isPending || updateVehicle.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{vehicle ? "Voertuig Bewerken" : "Voertuig Toevoegen"}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="brand">Merk</Label>
              <Input
                id="brand"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                placeholder="Mercedes"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">Model *</Label>
              <Input
                id="model"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="E-Klasse"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="license_plate">Kenteken *</Label>
              <Input
                id="license_plate"
                value={formData.license_plate}
                onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
                placeholder="1-ABC-123"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Kleur</Label>
              <Input
                id="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="Zwart"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="seats">Stoelen</Label>
              <Select
                value={formData.seats.toString()}
                onValueChange={(value) => setFormData({ ...formData, seats: parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <SelectItem key={n} value={n.toString()}>
                      {n} stoelen
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: typeof formData.status) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Beschikbaar</SelectItem>
                  <SelectItem value="in_use">In gebruik</SelectItem>
                  <SelectItem value="maintenance">Onderhoud</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="home_base">Thuisbasis</Label>
            <Input
              id="home_base"
              value={formData.home_base}
              onChange={(e) => setFormData({ ...formData, home_base: e.target.value })}
              placeholder="Brussel"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="image_url">Afbeelding URL</Label>
            <Input
              id="image_url"
              value={formData.image_url}
              onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
              placeholder="https://..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuleren
            </Button>
            <Button type="submit" variant="taxi" disabled={isLoading}>
              {isLoading ? "Bezig..." : vehicle ? "Opslaan" : "Toevoegen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default VehicleDialog;
