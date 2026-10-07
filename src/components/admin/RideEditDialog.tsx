import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RideWithDetails, useUpdateRide } from "@/hooks/useRidesAdmin";
import { useDrivers } from "@/hooks/useDrivers";
import { useVehicles } from "@/hooks/useVehicles";
import { format } from "date-fns";
import { ChironCorrectionSection } from "@/components/admin/ChironCorrectionSection";

const toLocalInput = (iso: string | null | undefined) =>
  iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : "";

const SOURCE_LABELS: Record<string, string> = { gps: "GPS", app: "App", manual: "Manueel", admin: "Admin", route: "Geplande route" };
const SourceTag = ({ v }: { v: string | null | undefined }) => (
  <span className="ml-1 text-xs font-normal text-muted-foreground">({v ? SOURCE_LABELS[v] ?? v : "geen"})</span>
);

interface RideEditDialogProps {
  ride: RideWithDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusOptions = [
  { value: "pending", label: "Wachtend" },
  { value: "accepted", label: "Geaccepteerd" },
  { value: "in_progress", label: "Onderweg" },
  { value: "completed", label: "Voltooid" },
  { value: "cancelled", label: "Geannuleerd" },
];

const paymentMethodOptions = [
  { value: "stripe", label: "Kaart" },
  { value: "wallet", label: "Wallet" },
  { value: "cash", label: "Cash" },
  { value: "invoice", label: "Factuur" },
];

const paymentStatusOptions = [
  { value: "pending", label: "In afwachting" },
  { value: "paid", label: "Betaald" },
  { value: "failed", label: "Mislukt" },
];

export const RideEditDialog = ({ ride, open, onOpenChange }: RideEditDialogProps) => {
  useUpdateBlocker("ride-edit", open);
  const { data: drivers } = useDrivers();
  const { data: vehicles } = useVehicles();
  const updateRide = useUpdateRide();

  const [formData, setFormData] = useState({
    pickup_location: "",
    dropoff_location: "",
    pickup_time: "",
    price: "",
    status: "pending" as string,
    driver_id: "",
    vehicle_id: "",
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    notes: "",
    payment_method: "",
    payment_status: "",
    started_at: "",
    completed_at: "",
    actual_distance_km: "",
    actual_start_lat: "",
    actual_start_lng: "",
    actual_end_lat: "",
    actual_end_lng: "",
  });

  const [initialJson, setInitialJson] = useState("");
  useEffect(() => {
    if (ride) {
      const init = {
        pickup_location: ride.pickup_location || "",
        dropoff_location: ride.dropoff_location || "",
        pickup_time: ride.pickup_time ? format(new Date(ride.pickup_time), "yyyy-MM-dd'T'HH:mm") : "",
        price: ride.price?.toString() || "",
        status: ride.status || "pending",
        driver_id: ride.driver_id || "",
        vehicle_id: ride.vehicle_id || "",
        customer_name: ride.customer_name || "",
        customer_email: ride.customer_email || "",
        customer_phone: ride.customer_phone || "",
        notes: ride.notes || "",
        payment_method: ride.payment_method || "",
        payment_status: ride.payment_status || "",
        started_at: toLocalInput(ride.started_at),
        completed_at: toLocalInput(ride.completed_at),
        actual_distance_km: ride.actual_distance_km?.toString() ?? "",
        actual_start_lat: ride.actual_start_lat?.toString() ?? "",
        actual_start_lng: ride.actual_start_lng?.toString() ?? "",
        actual_end_lat: ride.actual_end_lat?.toString() ?? "",
        actual_end_lng: ride.actual_end_lng?.toString() ?? "",
      };
      setFormData(init);
      setInitialJson(JSON.stringify(init));
    }
  }, [ride]);
  const isDirty = initialJson !== "" && JSON.stringify(formData) !== initialJson;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ride) return;

    const numOrNull = (v: string) => (v.trim() === "" ? null : parseFloat(v.replace(",", ".")));
    const timesChanged =
      formData.started_at !== toLocalInput(ride.started_at) ||
      formData.completed_at !== toLocalInput(ride.completed_at);
    const distance = numOrNull(formData.actual_distance_km);
    const distanceChanged = distance !== (ride.actual_distance_km ?? null);
    const actualFields: Record<string, unknown> = {
      actual_start_lat: numOrNull(formData.actual_start_lat),
      actual_start_lng: numOrNull(formData.actual_start_lng),
      actual_end_lat: numOrNull(formData.actual_end_lat),
      actual_end_lng: numOrNull(formData.actual_end_lng),
    };
    if (timesChanged) {
      actualFields.started_at = formData.started_at ? new Date(formData.started_at).toISOString() : null;
      actualFields.completed_at = formData.completed_at ? new Date(formData.completed_at).toISOString() : null;
      actualFields.time_source = "admin";
    }
    if (distanceChanged) {
      actualFields.actual_distance_km = distance;
      actualFields.distance_source = distance == null ? null : "admin";
    }

    updateRide.mutate({
      ...actualFields,
      id: ride.id,
      pickup_location: formData.pickup_location,
      dropoff_location: formData.dropoff_location,
      pickup_time: new Date(formData.pickup_time).toISOString(),
      price: formData.price ? parseFloat(formData.price) : null,
      status: formData.status as "pending" | "accepted" | "in_progress" | "completed" | "cancelled",
      driver_id: formData.driver_id || null,
      vehicle_id: formData.vehicle_id || null,
      customer_name: formData.customer_name || null,
      customer_email: formData.customer_email || null,
      customer_phone: formData.customer_phone || null,
      notes: formData.notes || null,
      payment_method: formData.payment_method as "wallet" | "stripe" | "cash" | "invoice" | null,
      payment_status: formData.payment_status || null,
    }, {
      onSuccess: () => onOpenChange(false),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Rit bewerken</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Route Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Route</h3>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="pickup_location">Ophaaladres</Label>
                <Input
                  id="pickup_location"
                  value={formData.pickup_location}
                  onChange={(e) => setFormData(f => ({ ...f, pickup_location: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dropoff_location">Bestemmingsadres</Label>
                <Input
                  id="dropoff_location"
                  value={formData.dropoff_location}
                  onChange={(e) => setFormData(f => ({ ...f, dropoff_location: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pickup_time">Ophaaltijd</Label>
                <Input
                  id="pickup_time"
                  type="datetime-local"
                  value={formData.pickup_time}
                  onChange={(e) => setFormData(f => ({ ...f, pickup_time: e.target.value }))}
                  required
                />
              </div>
            </div>
          </div>

          {/* Customer Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Klant</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customer_name">Naam</Label>
                <Input
                  id="customer_name"
                  value={formData.customer_name}
                  onChange={(e) => setFormData(f => ({ ...f, customer_name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customer_email">E-mail</Label>
                <Input
                  id="customer_email"
                  type="email"
                  value={formData.customer_email}
                  onChange={(e) => setFormData(f => ({ ...f, customer_email: e.target.value }))}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="customer_phone">Telefoon</Label>
                <Input
                  id="customer_phone"
                  value={formData.customer_phone}
                  onChange={(e) => setFormData(f => ({ ...f, customer_phone: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Assignment Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Toewijzing</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Chauffeur</Label>
                <Select
                  value={formData.driver_id || "none"}
                  onValueChange={(v) => setFormData(f => ({ ...f, driver_id: v === "none" ? "" : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecteer chauffeur" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Niet toegewezen</SelectItem>
                    {drivers?.map((driver) => (
                      <SelectItem key={driver.id} value={driver.id}>
                        {driver.profile?.full_name || driver.profile?.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Voertuig</Label>
                <Select
                  value={formData.vehicle_id || "none"}
                  onValueChange={(v) => setFormData(f => ({ ...f, vehicle_id: v === "none" ? "" : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecteer voertuig" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Niet toegewezen</SelectItem>
                    {vehicles?.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        {vehicle.license_plate} - {vehicle.brand} {vehicle.model}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Status & Payment Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Status & Betaling</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v) => setFormData(f => ({ ...f, status: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Prijs (€)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData(f => ({ ...f, price: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Betaalmethode</Label>
                <Select
                  value={formData.payment_method || "none"}
                  onValueChange={(v) => setFormData(f => ({ ...f, payment_method: v === "none" ? "" : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecteer methode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Niet ingesteld</SelectItem>
                    {paymentMethodOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Betaalstatus</Label>
                <Select
                  value={formData.payment_status || "none"}
                  onValueChange={(v) => setFormData(f => ({ ...f, payment_status: v === "none" ? "" : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecteer status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Niet ingesteld</SelectItem>
                    {paymentStatusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Werkelijke ritgegevens (Chiron) */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Werkelijke ritgegevens</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="started_at">Werkelijke vertrektijd <SourceTag v={ride?.time_source} /></Label>
                <Input id="started_at" type="datetime-local" value={formData.started_at}
                  onChange={(e) => setFormData(f => ({ ...f, started_at: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="completed_at">Werkelijke aankomsttijd <SourceTag v={ride?.time_source} /></Label>
                <Input id="completed_at" type="datetime-local" value={formData.completed_at}
                  onChange={(e) => setFormData(f => ({ ...f, completed_at: e.target.value }))} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="actual_distance_km">Afgelegde afstand (km) <SourceTag v={ride?.distance_source} /></Label>
                <Input id="actual_distance_km" type="number" step="0.001" min="0" value={formData.actual_distance_km}
                  onChange={(e) => setFormData(f => ({ ...f, actual_distance_km: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Werkelijk vertrekpunt (lat / lng) <SourceTag v={ride?.actual_start_lat != null ? "gps" : null} /></Label>
                <div className="flex gap-2">
                  <Input type="number" step="0.00001" placeholder="lat" value={formData.actual_start_lat}
                    onChange={(e) => setFormData(f => ({ ...f, actual_start_lat: e.target.value }))} />
                  <Input type="number" step="0.00001" placeholder="lng" value={formData.actual_start_lng}
                    onChange={(e) => setFormData(f => ({ ...f, actual_start_lng: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Werkelijk aankomstpunt (lat / lng) <SourceTag v={ride?.actual_end_lat != null ? "gps" : null} /></Label>
                <div className="flex gap-2">
                  <Input type="number" step="0.00001" placeholder="lat" value={formData.actual_end_lat}
                    onChange={(e) => setFormData(f => ({ ...f, actual_end_lat: e.target.value }))} />
                  <Input type="number" step="0.00001" placeholder="lng" value={formData.actual_end_lng}
                    onChange={(e) => setFormData(f => ({ ...f, actual_end_lng: e.target.value }))} />
                </div>
              </div>
            </div>
          </div>

          {/* Notes Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Notities</h3>
            <Textarea
              placeholder="Voeg notities toe voor deze rit..."
              value={formData.notes}
              onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
              rows={3}
            />
          </div>

          {ride && (ride.status === "completed" || ride.status === "in_progress") && (
            <ChironCorrectionSection rideId={ride.id} isDirty={isDirty} />
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuleren
            </Button>
            <Button type="submit" disabled={updateRide.isPending}>
              {updateRide.isPending ? "Opslaan..." : "Opslaan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
