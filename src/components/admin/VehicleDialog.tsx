import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, AlertTriangle, Users, Upload, X, Image } from "lucide-react";
import { useCreateVehicle, useUpdateVehicle, useDeleteVehicle, VehicleWithDriver } from "@/hooks/useVehicles";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface VehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle?: VehicleWithDriver | null;
}

const VehicleDialog = ({ open, onOpenChange, vehicle }: VehicleDialogProps) => {
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const deleteVehicle = useDeleteVehicle();
  
  const isEditMode = !!vehicle;
  const hasDrivers = vehicle?.drivers && vehicle.drivers.length > 0;
  const driverCount = vehicle?.driverCount || 0;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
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
      setPreviewUrl(vehicle.image_url || null);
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
      setPreviewUrl(null);
    }
    setSelectedFile(null);
  }, [vehicle, open]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.includes('png')) {
        toast.error("Alleen PNG bestanden zijn toegestaan");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Bestand mag maximaal 5MB zijn");
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFormData({ ...formData, image_url: "" });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!selectedFile) return formData.image_url || null;
    
    setIsUploading(true);
    try {
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('vehicle-images')
        .upload(fileName, selectedFile);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('vehicle-images')
        .getPublicUrl(fileName);
      
      return publicUrl;
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Fout bij uploaden afbeelding");
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const imageUrl = await uploadImage();
    const dataToSubmit = { ...formData, image_url: imageUrl || "" };
    
    if (vehicle) {
      await updateVehicle.mutateAsync({ id: vehicle.id, ...dataToSubmit });
    } else {
      await createVehicle.mutateAsync(dataToSubmit);
    }
    
    onOpenChange(false);
  };

  const handleDelete = async () => {
    if (!vehicle) return;
    await deleteVehicle.mutateAsync(vehicle.id);
    onOpenChange(false);
  };

  const isLoading = createVehicle.isPending || updateVehicle.isPending || isUploading;
  const isDeleting = deleteVehicle.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Voertuig Bewerken" : "Voertuig Toevoegen"}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="brand">Merk</Label>
              <Input
                id="brand"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                placeholder="bv. Mercedes-Benz"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">Model *</Label>
              <Input
                id="model"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="bv. E-Klasse"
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
              <Label htmlFor="seats">Max. passagiers</Label>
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
                      {n} passagiers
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
            <Label>Afbeelding (PNG)</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,image/png"
              onChange={handleFileSelect}
              className="hidden"
            />
            
            {previewUrl ? (
              <div className="relative">
                <img 
                  src={previewUrl} 
                  alt="Vehicle preview" 
                  className="w-full h-32 object-cover rounded-lg border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 h-6 w-6"
                  onClick={handleRemoveImage}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full h-32 flex flex-col gap-2 border-dashed"
                onClick={() => fileInputRef.current?.click()}
              >
                <Image className="w-8 h-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Klik om een PNG te uploaden</span>
              </Button>
            )}
          </div>

          {/* Show linked drivers info in edit mode */}
          {isEditMode && hasDrivers && (
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">Gekoppelde chauffeurs:</span>
                <span className="text-muted-foreground">
                  {vehicle?.drivers?.map(d => d.profile?.full_name || d.profile?.email).join(", ")}
                </span>
              </div>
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
                    <AlertDialogTitle className="flex items-center gap-2">
                      {hasDrivers && <AlertTriangle className="w-5 h-5 text-destructive" />}
                      Voertuig verwijderen?
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div className="space-y-3">
                        <p>
                          Weet je zeker dat je <strong>{vehicle?.brand} {vehicle?.model} ({vehicle?.license_plate})</strong> wilt verwijderen? 
                          Deze actie kan niet ongedaan worden gemaakt.
                        </p>
                        
                        {hasDrivers && (
                          <Alert className="border-destructive/50 bg-destructive/10">
                            <AlertTriangle className="h-4 w-4 text-destructive" />
                            <AlertDescription className="text-destructive">
                              <strong>Let op!</strong> Dit voertuig heeft {driverCount} gekoppelde chauffeur{driverCount !== 1 ? "s" : ""}:
                              <ul className="mt-1 ml-4 list-disc">
                                {vehicle?.drivers?.map(d => (
                                  <li key={d.id}>{d.profile?.full_name || d.profile?.email}</li>
                                ))}
                              </ul>
                              <p className="mt-2">
                                Deze chauffeurs verliezen hun wagen-toewijzing en kunnen geen ritten meer ontvangen totdat ze aan een nieuwe wagen worden gekoppeld.
                              </p>
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuleren</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {hasDrivers ? "Toch verwijderen" : "Verwijderen"}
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
                {isLoading ? "Bezig..." : isEditMode ? "Opslaan" : "Toevoegen"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default VehicleDialog;