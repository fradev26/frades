import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Users, Trash2, Eye, EyeOff, Copy, Check, KeyRound } from "lucide-react";
import { useVehicles } from "@/hooks/useVehicles";
import { useInviteDriver, useUpdateDriver, useDeleteDriver, DriverWithDetails } from "@/hooks/useDrivers";
import { useResetDriverPassword } from "@/hooks/useResetDriverPassword";

interface DriverDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver?: DriverWithDetails | null;
}

interface CreatedCredentials {
  email: string;
  password: string;
}

type DialogMode = "form" | "created" | "reset";

const MAX_DRIVERS_PER_VEHICLE = 5;

const DriverDialog = ({ open, onOpenChange, driver }: DriverDialogProps) => {
  const { data: vehicles } = useVehicles();
  const inviteDriver = useInviteDriver();
  const updateDriver = useUpdateDriver();
  const deleteDriver = useDeleteDriver();
  const resetPassword = useResetDriverPassword();
  
  const isEditMode = !!driver;
  
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    licenseNumber: "",
    vehicleId: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [dialogMode, setDialogMode] = useState<DialogMode>("form");
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);
  const [showCredentialsPassword, setShowCredentialsPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Reset password form state
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [resetPasswordError, setResetPasswordError] = useState("");

  // Reset form when dialog opens/closes or driver changes
  useEffect(() => {
    if (open) {
      setDialogMode("form");
      setCredentials(null);
      setCopied(false);
      setPasswordError("");
      setNewPassword("");
      setConfirmNewPassword("");
      setResetPasswordError("");
      
      if (driver) {
        setFormData({
          fullName: driver.profile?.full_name || "",
          email: driver.profile?.email || "",
          phone: driver.profile?.phone || "",
          licenseNumber: driver.license_number || "",
          vehicleId: driver.vehicle_id || "",
          password: "",
          confirmPassword: "",
        });
      } else {
        setFormData({
          fullName: "",
          email: "",
          phone: "",
          licenseNumber: "",
          vehicleId: "",
          password: "",
          confirmPassword: "",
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

  const validatePasswords = () => {
    if (!isEditMode) {
      if (formData.password.length < 6) {
        setPasswordError("Wachtwoord moet minimaal 6 karakters zijn");
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        setPasswordError("Wachtwoorden komen niet overeen");
        return false;
      }
    }
    setPasswordError("");
    return true;
  };

  const validateResetPasswords = () => {
    if (newPassword.length < 6) {
      setResetPasswordError("Wachtwoord moet minimaal 6 karakters zijn");
      return false;
    }
    if (newPassword !== confirmNewPassword) {
      setResetPasswordError("Wachtwoorden komen niet overeen");
      return false;
    }
    setResetPasswordError("");
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validatePasswords()) return;
    
    if (isEditMode && driver) {
      // Update existing driver
      await updateDriver.mutateAsync({
        id: driver.id,
        license_number: formData.licenseNumber || null,
        vehicle_id: formData.vehicleId || null,
      });
      onOpenChange(false);
    } else {
      // Create new driver with password
      await inviteDriver.mutateAsync({
        email: formData.email,
        fullName: formData.fullName,
        phone: formData.phone || undefined,
        licenseNumber: formData.licenseNumber || undefined,
        vehicleId: formData.vehicleId || undefined,
        password: formData.password,
      });
      
      // Show success dialog with credentials
      setCredentials({
        email: formData.email,
        password: formData.password,
      });
      setDialogMode("created");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateResetPasswords() || !driver?.profile?.id) return;
    
    await resetPassword.mutateAsync({
      userId: driver.profile.id,
      newPassword: newPassword,
    });
    
    // Show success with new credentials
    setCredentials({
      email: driver.profile.email,
      password: newPassword,
    });
    setDialogMode("created");
  };

  const handleDelete = async () => {
    if (!driver) return;
    await deleteDriver.mutateAsync(driver.id);
    onOpenChange(false);
  };

  const handleCopyCredentials = async () => {
    if (!credentials) return;
    
    const text = `E-mail: ${credentials.email}\nWachtwoord: ${credentials.password}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setDialogMode("form");
    setCredentials(null);
    onOpenChange(false);
  };

  const isLoading = inviteDriver.isPending || updateDriver.isPending;
  const isDeleting = deleteDriver.isPending;
  const isResetting = resetPassword.isPending;

  // Success dialog showing credentials (for both create and reset)
  if (dialogMode === "created" && credentials) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-success">
              <Check className="w-5 h-5" />
              {isEditMode ? "Wachtwoord Gereset" : "Chauffeur Toegevoegd"}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              De chauffeur kan nu inloggen met onderstaande gegevens:
            </p>
            
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">E-mail</Label>
                <p className="font-mono text-sm">{credentials.email}</p>
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Wachtwoord</Label>
                <div className="flex items-center gap-2">
                  <p className="font-mono text-sm flex-1">
                    {showCredentialsPassword ? credentials.password : "••••••••"}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setShowCredentialsPassword(!showCredentialsPassword)}
                  >
                    {showCredentialsPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
            
            <Alert className="border-warning bg-warning/10">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <AlertDescription className="text-warning text-sm">
                Noteer deze gegevens! Het wachtwoord wordt niet opnieuw getoond.
              </AlertDescription>
            </Alert>
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleCopyCredentials}
              className="flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Gekopieerd!" : "Kopiëren"}
            </Button>
            <Button variant="taxi" onClick={handleClose}>
              Sluiten
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Reset password form
  if (dialogMode === "reset" && isEditMode && driver) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="w-5 h-5" />
              Wachtwoord Resetten
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-sm">
                <span className="text-muted-foreground">Chauffeur:</span>{" "}
                <strong>{driver.profile?.full_name || driver.profile?.email}</strong>
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">Nieuw wachtwoord *</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setResetPasswordError("");
                  }}
                  placeholder="Minimaal 6 karakters"
                  required
                  minLength={6}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmNewPassword">Bevestig nieuw wachtwoord *</Label>
              <div className="relative">
                <Input
                  id="confirmNewPassword"
                  type={showConfirmNewPassword ? "text" : "password"}
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    setResetPasswordError("");
                  }}
                  placeholder="Herhaal wachtwoord"
                  required
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                >
                  {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {resetPasswordError && (
              <Alert variant="destructive">
                <AlertDescription>{resetPasswordError}</AlertDescription>
              </Alert>
            )}

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogMode("form")}>
                Terug
              </Button>
              <Button type="submit" variant="taxi" disabled={isResetting}>
                {isResetting ? "Bezig..." : "Wachtwoord Resetten"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  // Main form
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Chauffeur Bewerken" : "Nieuwe Chauffeur Toevoegen"}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Volledige naam *</Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="Volledige naam"
              required={!isEditMode}
              disabled={isEditMode}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mailadres *</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="naam@voorbeeld.be"
              required={!isEditMode}
              disabled={isEditMode}
            />
          </div>

          {!isEditMode && (
            <>
              <div className="space-y-2">
                <Label htmlFor="password">Wachtwoord *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      setPasswordError("");
                    }}
                    placeholder="Minimaal 6 karakters"
                    required
                    minLength={6}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Bevestig wachtwoord *</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={(e) => {
                      setFormData({ ...formData, confirmPassword: e.target.value });
                      setPasswordError("");
                    }}
                    placeholder="Herhaal wachtwoord"
                    required
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              {passwordError && (
                <Alert variant="destructive">
                  <AlertDescription>{passwordError}</AlertDescription>
                </Alert>
              )}
            </>
          )}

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
            <Alert className="border-warning bg-warning/10">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <AlertDescription className="text-warning text-sm">
                Deze wagen heeft bijna het maximum aantal chauffeurs bereikt ({MAX_DRIVERS_PER_VEHICLE}).
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            {isEditMode && (
              <div className="flex gap-2 w-full sm:w-auto sm:mr-auto">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      type="button" 
                      variant="destructive" 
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
                
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => setDialogMode("reset")}
                >
                  <KeyRound className="w-4 h-4 mr-2" />
                  Wachtwoord
                </Button>
              </div>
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

export default DriverDialog;
