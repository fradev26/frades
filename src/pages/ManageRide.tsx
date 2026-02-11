import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { 
  MapPin, 
  Calendar, 
  Clock, 
  Car, 
  User, 
  Phone, 
  Euro,
  Edit,
  X,
  Check,
  AlertTriangle,
  Lock,
  Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

interface RideData {
  id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  price: number | null;
  status: string;
  payment_status: string;
  booking_mode: string;
  hourly_duration: number | null;
  estimated_distance_km: number | null;
  estimated_duration_minutes: number | null;
  customer_email: string | null;
  customer_phone: string | null;
}

interface DriverData {
  full_name: string | null;
  phone: string | null;
}

interface VehicleData {
  model: string;
  brand: string | null;
  license_plate: string;
  color: string | null;
}

interface ManageRideResponse {
  ride: RideData;
  driver: DriverData | null;
  vehicle: VehicleData | null;
  canModify: boolean;
  canCancel: boolean;
  hoursUntilPickup: number;
}

const ManageRide = () => {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ManageRideResponse | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    pickup_location: "",
    dropoff_location: "",
    pickup_time: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  useEffect(() => {
    if (token) {
      fetchRide();
    }
  }, [token]);

  const fetchRide = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: response, error: fetchError } = await supabase.functions.invoke(
        "manage-ride",
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          body: null,
        }
      );

      // Since invoke doesn't support query params, we need to call it differently
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-ride?token=${token}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Rit niet gevonden");
      }

      const rideData: ManageRideResponse = await res.json();
      setData(rideData);
      setEditForm({
        pickup_location: rideData.ride.pickup_location,
        dropoff_location: rideData.ride.dropoff_location,
        pickup_time: format(new Date(rideData.ride.pickup_time), "yyyy-MM-dd'T'HH:mm"),
      });
    } catch (err) {
      console.error("Error fetching ride:", err);
      setError(err instanceof Error ? err.message : "Er is een fout opgetreden");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!token) return;

    try {
      setIsSaving(true);

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-ride`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            updates: {
              pickup_location: editForm.pickup_location,
              dropoff_location: editForm.dropoff_location,
              pickup_time: new Date(editForm.pickup_time).toISOString(),
            },
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Wijzigen mislukt");
      }

      toast({
        title: "Rit bijgewerkt",
        description: "Uw wijzigingen zijn opgeslagen. U ontvangt een bevestigingsmail.",
      });

      setIsEditing(false);
      fetchRide();
    } catch (err) {
      console.error("Error updating ride:", err);
      toast({
        title: "Fout bij wijzigen",
        description: err instanceof Error ? err.message : "Er is een fout opgetreden",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = async () => {
    if (!token) return;

    try {
      setIsCancelling(true);

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-ride`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Annuleren mislukt");
      }

      toast({
        title: "Rit geannuleerd",
        description: "Uw rit is geannuleerd. U ontvangt een bevestigingsmail.",
      });

      setShowCancelDialog(false);
      fetchRide();
    } catch (err) {
      console.error("Error cancelling ride:", err);
      toast({
        title: "Fout bij annuleren",
        description: err instanceof Error ? err.message : "Er is een fout opgetreden",
        variant: "destructive",
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      pending: { label: "Gepland", variant: "default" },
      accepted: { label: "Bevestigd", variant: "default" },
      in_progress: { label: "Onderweg", variant: "secondary" },
      completed: { label: "Voltooid", variant: "outline" },
      cancelled: { label: "Geannuleerd", variant: "destructive" },
    };
    
    const config = statusMap[status] || { label: status, variant: "outline" as const };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-2xl mx-auto px-4 py-12">
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Rit laden...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-2xl mx-auto px-4 py-12">
          <Card className="text-center py-12">
            <CardContent>
              <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Rit niet gevonden</h2>
              <p className="text-muted-foreground mb-6">
                {error || "Deze rit bestaat niet of de link is verlopen."}
              </p>
              <Button asChild>
                <Link to="/">Terug naar home</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const { ride, driver, vehicle, canModify, canCancel, hoursUntilPickup } = data;
  const pickupDate = new Date(ride.pickup_time);
  const isCancelled = ride.status === "cancelled";
  const isCompleted = ride.status === "completed";

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-2xl mx-auto px-4 py-8 pb-24 md:py-12">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            Uw Rit
          </h1>
          <p className="text-muted-foreground">
            Bekijk of wijzig uw ritgegevens
          </p>
        </div>

        {/* Status Banner */}
        {isCancelled && (
          <Card className="mb-6 border-destructive bg-destructive/5">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <X className="h-5 w-5 text-destructive" />
                <div>
                  <p className="font-medium text-destructive">Deze rit is geannuleerd</p>
                  <p className="text-sm text-muted-foreground">
                    Indien van toepassing ontvangt u een terugbetaling binnen 5-10 werkdagen.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {isCompleted && (
          <Card className="mb-6 border-primary/50 bg-primary/5">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <Check className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium text-primary">Rit voltooid</p>
                  <p className="text-sm text-muted-foreground">
                    Bedankt dat u met FRADES heeft gereisd!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Ride Details Card */}
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Ritdetails</CardTitle>
            {getStatusBadge(ride.status)}
          </CardHeader>
          <CardContent className="space-y-4">
            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="pickup">Ophaallocatie</Label>
                  <Input
                    id="pickup"
                    value={editForm.pickup_location}
                    onChange={(e) => setEditForm({ ...editForm, pickup_location: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="dropoff">Bestemming</Label>
                  <Input
                    id="dropoff"
                    value={editForm.dropoff_location}
                    onChange={(e) => setEditForm({ ...editForm, dropoff_location: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="time">Datum & Tijd</Label>
                  <Input
                    id="time"
                    type="datetime-local"
                    value={editForm.pickup_time}
                    onChange={(e) => setEditForm({ ...editForm, pickup_time: e.target.value })}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Opslaan...
                      </>
                    ) : (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Opslaan
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={() => setIsEditing(false)}>
                    Annuleren
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Ophaallocatie</p>
                    <p className="font-medium">{ride.pickup_location}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Bestemming</p>
                    <p className="font-medium">{ride.dropoff_location}</p>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Datum</p>
                      <p className="font-medium">
                        {format(pickupDate, "d MMMM yyyy", { locale: nl })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Tijd</p>
                      <p className="font-medium">{format(pickupDate, "HH:mm")}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="flex items-start gap-3">
                  <Euro className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Prijs</p>
                    <p className="font-semibold text-lg">
                      {ride.price !== null ? `€${ride.price.toFixed(2)}` : "Op aanvraag"}
                    </p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Driver & Vehicle Card */}
        {(driver || vehicle) && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Uw Chauffeur</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {driver && (
                <>
                  <div className="flex items-start gap-3">
                    <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Naam</p>
                      <p className="font-medium">{driver.full_name || "Wordt toegewezen"}</p>
                    </div>
                  </div>

                  {driver.phone && (
                    <div className="flex items-start gap-3">
                      <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm text-muted-foreground">Telefoon</p>
                        <a href={`tel:${driver.phone}`} className="font-medium text-primary hover:underline">
                          {driver.phone}
                        </a>
                      </div>
                    </div>
                  )}
                </>
              )}

              {vehicle && (
                <>
                  <Separator />
                  <div className="flex items-start gap-3">
                    <Car className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Voertuig</p>
                      <p className="font-medium">
                        {vehicle.brand} {vehicle.model}
                        {vehicle.color && ` (${vehicle.color})`}
                      </p>
                      <p className="text-sm text-muted-foreground">{vehicle.license_plate}</p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        {!isCancelled && !isCompleted && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-3">
                {canModify ? (
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => setIsEditing(true)}
                    disabled={isEditing}
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Rit Wijzigen
                  </Button>
                ) : (
                  <Button variant="outline" className="flex-1" disabled>
                    <Lock className="mr-2 h-4 w-4" />
                    Wijzigen niet mogelijk
                  </Button>
                )}

                {canCancel ? (
                  <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="flex-1">
                        <X className="mr-2 h-4 w-4" />
                        Rit Annuleren
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Weet u het zeker?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Uw rit op {format(pickupDate, "d MMMM yyyy", { locale: nl })} om{" "}
                          {format(pickupDate, "HH:mm")} wordt geannuleerd. U ontvangt een bevestigingsmail.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Terug</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleCancel}
                          disabled={isCancelling}
                          className="bg-destructive hover:bg-destructive/90"
                        >
                          {isCancelling ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Annuleren...
                            </>
                          ) : (
                            "Ja, annuleer rit"
                          )}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <Button variant="outline" className="flex-1" disabled>
                    <Lock className="mr-2 h-4 w-4" />
                    Annuleren niet mogelijk
                  </Button>
                )}
              </div>

              {!canModify && !canCancel && hoursUntilPickup <= 24 && (
                <p className="text-sm text-muted-foreground text-center mt-4">
                  Wijzigen of annuleren is alleen mogelijk tot 24 uur voor vertrek.
                  <br />
                  Neem contact op met ons voor uitzonderingen.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Account Activation CTA */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="py-6">
            <div className="text-center">
              <Lock className="h-8 w-8 text-primary mx-auto mb-3" />
              <h3 className="font-semibold text-lg mb-2">Activeer uw account</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Bekijk al uw ritten, sla voorkeuren op en boek sneller met een account.
              </p>
              <Button asChild>
                <Link to="/auth">Account Activeren</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default ManageRide;
