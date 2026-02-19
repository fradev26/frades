import { useState } from "react";
import { BusinessLayout } from "@/components/business/BusinessLayout";
import { RideTypeSelector, type RideType } from "@/components/business/RideTypeSelector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, Loader2, Shield, Plane, FileText, Clock } from "lucide-react";

export default function BusinessBooking() {
  const { user } = useAuth();
  const { isPremium } = useCorporatePremium();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [rideType, setRideType] = useState<RideType | null>(
    (searchParams.get("type") as RideType) || null
  );
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [flightNumber, setFlightNumber] = useState("");
  const [selectedAirport, setSelectedAirport] = useState("");
  const [region, setRegion] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const { data: airportConfigs = [] } = useQuery({
    queryKey: ["business-config", "airport_flat_rate"],
    queryFn: async () => {
      const { data } = await supabase
        .from("business_bookings_config")
        .select("*")
        .eq("type", "airport_flat_rate")
        .eq("is_active", true);
      return data ?? [];
    },
  });

  const { data: execConfigs = [] } = useQuery({
    queryKey: ["business-config", "executive_block"],
    queryFn: async () => {
      const { data } = await supabase
        .from("business_bookings_config")
        .select("*")
        .eq("type", "executive_block")
        .eq("is_active", true);
      return data ?? [];
    },
  });

  const selectedAirportConfig = airportConfigs.find(a => a.id === selectedAirport);
  const execConfig = execConfigs.find(e =>
    rideType === "executive_half" ? e.name === "Halve Dag" : e.name === "Volledige Dag"
  );

  const getDisplayPrice = () => {
    if (rideType === "airport" && selectedAirportConfig) {
      let price = selectedAirportConfig.price;
      if (isPremium) price = price * 0.95;
      return price;
    }
    if (rideType === "executive_half" || rideType === "executive_full") {
      return execConfig?.price ?? (rideType === "executive_half" ? 360 : 690);
    }
    return 95;
  };

  const getPriceLabel = () => {
    if (rideType === "airport") return `Premium Airport Service – €${getDisplayPrice().toFixed(0)}`;
    if (rideType?.startsWith("executive")) return `Executive Chauffeur – €${getDisplayPrice().toFixed(0)}`;
    return `Premium Transfer – vanaf €${getDisplayPrice().toFixed(0)}`;
  };

  const createRideMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("create-business-ride", {
        body: {
          ride_type: rideType,
          pickup_location: pickup,
          dropoff_location: rideType === "airport" ? selectedAirportConfig?.name : dropoff,
          pickup_time: `${date}T${time}:00`,
          passengers: parseInt(passengers),
          flight_number: flightNumber || undefined,
          airport_config_id: selectedAirport || undefined,
          executive_config_id: execConfig?.id || undefined,
          region: region || undefined,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      setConfirmed(true);
      queryClient.invalidateQueries({ queryKey: ["business-rides"] });
      toast.success("Rit bevestigd – gefactureerd eind maand");
    },
    onError: (err: any) => {
      toast.error(err.message || "Fout bij het aanmaken van de rit");
    },
  });

  const canSubmit = () => {
    if (!rideType || !date || !time) return false;
    if (rideType === "standard" && (!pickup || !dropoff)) return false;
    if (rideType === "airport" && !selectedAirport) return false;
    if ((rideType === "executive_half" || rideType === "executive_full") && !pickup) return false;
    return true;
  };

  if (confirmed) {
    return (
      <BusinessLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
          <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center">
            <Check className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Rit bevestigd</h2>
            <p className="text-muted-foreground mt-2">Gefactureerd eind maand. Geen betaling nodig.</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => { setConfirmed(false); setRideType(null); }} variant="outline">
              Nieuwe rit boeken
            </Button>
            <Button onClick={() => navigate("/business/bookings")}>
              Mijn boekingen
            </Button>
          </div>
        </div>
      </BusinessLayout>
    );
  }

  return (
    <BusinessLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nieuwe Rit Boeken</h1>
          <p className="text-muted-foreground mt-1">Persoonlijke chauffeur • Geen surge pricing</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main booking form */}
          <div className="lg:col-span-2 space-y-8">
            <RideTypeSelector value={rideType} onChange={setRideType} />

            {rideType && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle className="text-lg">{getPriceLabel()}</CardTitle>
                  {rideType === "airport" && selectedAirportConfig && (
                    <p className="text-sm text-muted-foreground">
                      Inclusief vluchttracking & parkeerkosten • {selectedAirportConfig.included_waiting_minutes} min wachttijd
                    </p>
                  )}
                  {rideType?.startsWith("executive") && execConfig && (
                    <p className="text-sm text-muted-foreground">
                      {execConfig.max_hours} uur inclusief • Extra uren à €{execConfig.extra_hour_rate}/u
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {rideType === "airport" && (
                    <div className="space-y-2">
                      <Label>Luchthaven</Label>
                      <Select value={selectedAirport} onValueChange={setSelectedAirport}>
                        <SelectTrigger><SelectValue placeholder="Selecteer luchthaven" /></SelectTrigger>
                        <SelectContent>
                          {airportConfigs.map(a => (
                            <SelectItem key={a.id} value={a.id}>
                              ✈ {a.name} – €{a.price}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>{rideType === "airport" ? "Ophaal-/Afzetlocatie" : "Ophaallocatie"}</Label>
                    <Input value={pickup} onChange={e => setPickup(e.target.value)} placeholder="Adres ingeven" />
                  </div>

                  {rideType === "standard" && (
                    <div className="space-y-2">
                      <Label>Bestemming</Label>
                      <Input value={dropoff} onChange={e => setDropoff(e.target.value)} placeholder="Bestemming ingeven" />
                    </div>
                  )}

                  {rideType?.startsWith("executive") && (
                    <div className="space-y-2">
                      <Label>Regio (indicatie)</Label>
                      <Input value={region} onChange={e => setRegion(e.target.value)} placeholder="Bv. Antwerpen, Brussel..." />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Datum</Label>
                      <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Tijd</Label>
                      <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
                    </div>
                  </div>

                  {rideType === "standard" && (
                    <div className="space-y-2">
                      <Label>Aantal passagiers</Label>
                      <Select value={passengers} onValueChange={setPassengers}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6].map(n => (
                            <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {rideType === "airport" && (
                    <div className="space-y-2">
                      <Label>Vluchtnummer (optioneel)</Label>
                      <Input value={flightNumber} onChange={e => setFlightNumber(e.target.value)} placeholder="Bv. SN3842" />
                    </div>
                  )}

                  {isPremium && rideType === "airport" && (
                    <p className="text-sm text-primary">✓ Corporate Premium: -5% luchthaventarief toegepast</p>
                  )}

                  <Button
                    className="w-full text-base py-6 mt-4"
                    size="lg"
                    disabled={!canSubmit() || createRideMutation.isPending}
                    onClick={() => createRideMutation.mutate()}
                  >
                    {createRideMutation.isPending ? (
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    ) : null}
                    Bevestigen – Gefactureerd eind maand
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Benefits sidebar */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Uw voordelen</h2>
            <Card>
              <CardContent className="p-5 space-y-5">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Geen surge pricing</p>
                    <p className="text-xs text-muted-foreground">Vaste tarieven, ongeacht vraag en aanbod</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Maandfacturatie</p>
                    <p className="text-xs text-muted-foreground">Geen betaling bij boeking. Eén factuur eind maand.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Plane className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Vluchttracking</p>
                    <p className="text-xs text-muted-foreground">Automatische aanpassing bij vluchtvertraging</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm">24/7 bereikbaar</p>
                    <p className="text-xs text-muted-foreground">Persoonlijke ondersteuning, altijd beschikbaar</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </BusinessLayout>
  );
}
