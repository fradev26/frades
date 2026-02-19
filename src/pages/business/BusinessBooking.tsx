import { useState, useMemo } from "react";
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
import { Check, Loader2, Shield, Plane, FileText, Clock, MapPin, Route, Timer } from "lucide-react";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";
import { useRouteCalculation } from "@/hooks/useRouteCalculation";
import { useServerPriceCalculation, formatPrice } from "@/hooks/useServerPriceCalculation";
import { useMapKitToken } from "@/hooks/useMapKitToken";

export default function BusinessBooking() {
  const { user } = useAuth();
  const { isPremium } = useCorporatePremium();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { data: mapkitToken } = useMapKitToken();

  const [rideType, setRideType] = useState<RideType | null>(
    (searchParams.get("type") as RideType) || null
  );
  const [pickup, setPickup] = useState("");
  const [pickupCoords, setPickupCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [dropoff, setDropoff] = useState("");
  const [dropoffCoords, setDropoffCoords] = useState<{ lat: number; lng: number } | null>(null);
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

  // Route calculation for standard rides
  const { route, isLoading: routeLoading } = useRouteCalculation({
    pickup: rideType === "standard" ? pickupCoords : null,
    dropoff: rideType === "standard" ? dropoffCoords : null,
    mapkitToken: mapkitToken || null,
  });

  // Build pickup time for price calculation
  const pickupTime = useMemo(() => {
    if (!date || !time) return null;
    return new Date(`${date}T${time}:00`);
  }, [date, time]);

  // Server-side price calculation for standard rides
  const priceParams = useMemo(() => {
    if (rideType !== "standard" || !route || !pickupTime) return null;
    return {
      mode: "route" as const,
      distanceKm: route.distance_km,
      durationMin: route.duration_minutes,
      pickupTime,
      pickupAddress: pickup,
      destinationAddress: dropoff,
      pickupLat: pickupCoords?.lat,
      pickupLng: pickupCoords?.lng,
      isOwnVehicle: false,
    };
  }, [rideType, route, pickupTime, pickup, dropoff, pickupCoords]);

  const { data: serverPrice, isLoading: priceLoading } = useServerPriceCalculation(priceParams);

  // Determine display price
  const getDisplayPrice = () => {
    if (rideType === "standard" && serverPrice) {
      // Apply business minimum of €95
      return Math.max(95, serverPrice.totalPrice);
    }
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
    if (rideType === "standard" && serverPrice) {
      return `Premium Transfer – €${getDisplayPrice().toFixed(2).replace(".", ",")}`;
    }
    return `Premium Transfer – vanaf €95`;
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
          // New fields for route/planning
          pickup_lat: pickupCoords?.lat,
          pickup_lng: pickupCoords?.lng,
          dropoff_lat: dropoffCoords?.lat,
          dropoff_lng: dropoffCoords?.lng,
          estimated_distance_km: route?.distance_km,
          estimated_duration_minutes: route?.duration_minutes,
          calculated_price: rideType === "standard" && serverPrice ? Math.max(95, serverPrice.totalPrice) : undefined,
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
    if (rideType === "standard" && (!pickup || !dropoff || !pickupCoords || !dropoffCoords)) return false;
    if (rideType === "standard" && !route) return false;
    if (rideType === "airport" && !selectedAirport) return false;
    if ((rideType === "executive_half" || rideType === "executive_full") && !pickup) return false;
    return true;
  };

  const isCalculating = routeLoading || priceLoading;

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
            <Button onClick={() => { setConfirmed(false); setRideType(null); setPickupCoords(null); setDropoffCoords(null); setPickup(""); setDropoff(""); }} variant="outline">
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
                    <AddressAutocomplete
                      value={pickup}
                      onChange={setPickup}
                      onSelect={(address, lat, lng) => {
                        setPickup(address);
                        if (lat && lng) setPickupCoords({ lat, lng });
                      }}
                      placeholder="Adres ingeven"
                      variant="pickup"
                    />
                  </div>

                  {rideType === "standard" && (
                    <div className="space-y-2">
                      <Label>Bestemming</Label>
                      <AddressAutocomplete
                        value={dropoff}
                        onChange={setDropoff}
                        onSelect={(address, lat, lng) => {
                          setDropoff(address);
                          if (lat && lng) setDropoffCoords({ lat, lng });
                        }}
                        placeholder="Bestemming ingeven"
                        variant="destination"
                      />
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

                  {/* Route & Price Info Card */}
                  {rideType === "standard" && (route || isCalculating) && (
                    <Card className="bg-muted/50 border-dashed">
                      <CardContent className="p-4 space-y-3">
                        {isCalculating ? (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-sm">Route & prijs berekenen...</span>
                          </div>
                        ) : route && (
                          <>
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-1.5">
                                <Route className="h-4 w-4 text-primary" />
                                <span className="font-medium">{route.distance_km} km</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Timer className="h-4 w-4 text-primary" />
                                <span className="font-medium">~{route.duration_minutes} min</span>
                              </div>
                              {route.is_estimate && (
                                <span className="text-xs text-muted-foreground">(schatting)</span>
                              )}
                            </div>

                            {serverPrice && (
                              <div className="space-y-1.5 text-sm border-t border-border pt-3">
                                <div className="flex justify-between text-muted-foreground">
                                  <span>Basisbedrag</span>
                                  <span>{formatPrice(serverPrice.basePrice)}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                  <span>Afstand ({route.distance_km} km)</span>
                                  <span>{formatPrice(serverPrice.distancePrice)}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                  <span>Tijd ({route.duration_minutes} min)</span>
                                  <span>{formatPrice(serverPrice.timePrice)}</span>
                                </div>
                                {serverPrice.nightSurcharge > 0 && (
                                  <div className="flex justify-between text-muted-foreground">
                                    <span>Nachttoeslag</span>
                                    <span>{formatPrice(serverPrice.nightSurcharge)}</span>
                                  </div>
                                )}
                                {serverPrice.weekendSurcharge > 0 && (
                                  <div className="flex justify-between text-muted-foreground">
                                    <span>Weekendtoeslag</span>
                                    <span>{formatPrice(serverPrice.weekendSurcharge)}</span>
                                  </div>
                                )}
                                {serverPrice.zonePositioningFee > 0 && (
                                  <div className="flex justify-between text-muted-foreground">
                                    <span>Positionering</span>
                                    <span>{formatPrice(serverPrice.zonePositioningFee)}</span>
                                  </div>
                                )}
                                {serverPrice.airportSurcharge > 0 && (
                                  <div className="flex justify-between text-muted-foreground">
                                    <span>Luchthventoeslag</span>
                                    <span>{formatPrice(serverPrice.airportSurcharge)}</span>
                                  </div>
                                )}
                                {serverPrice.minimumFareApplied && (
                                  <p className="text-xs text-muted-foreground italic">Minimumtarief toegepast</p>
                                )}
                                {serverPrice.totalPrice < 95 && (
                                  <p className="text-xs text-muted-foreground italic">Zakelijk minimumtarief €95 toegepast</p>
                                )}
                                <div className="flex justify-between font-semibold text-foreground border-t border-border pt-2 mt-2">
                                  <span>Totaal</span>
                                  <span>{formatPrice(Math.max(95, serverPrice.totalPrice))}</span>
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  <Button
                    className="w-full text-base py-6 mt-4"
                    size="lg"
                    disabled={!canSubmit() || createRideMutation.isPending || isCalculating}
                    onClick={() => createRideMutation.mutate()}
                  >
                    {createRideMutation.isPending ? (
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    ) : null}
                    {rideType === "standard" && serverPrice
                      ? `Bevestigen – ${formatPrice(getDisplayPrice())}`
                      : "Bevestigen – Gefactureerd eind maand"
                    }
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
