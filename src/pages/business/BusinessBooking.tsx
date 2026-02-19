import { useState, useMemo } from "react";
import { BusinessLayout } from "@/components/business/BusinessLayout";
import { RideTypeSelector, type RideType } from "@/components/business/RideTypeSelector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, Loader2, Shield, Plane, FileText, Clock, MapPin, Route, Timer, Plus, Trash2, RotateCcw } from "lucide-react";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";
import { useRouteCalculation } from "@/hooks/useRouteCalculation";
import { useServerPriceCalculation, formatPrice } from "@/hooks/useServerPriceCalculation";
import { useMapKitToken } from "@/hooks/useMapKitToken";

interface StopPoint {
  address: string;
  coords: { lat: number; lng: number } | null;
  waitMinutes: number;
}

const hourlyBlocks = [
  { hours: 2, price: 180 },
  { hours: 3, price: 270 },
  { hours: 4, price: 360 },
  { hours: 6, price: 510 },
  { hours: 8, price: 690 },
  { hours: 10, price: 850 },
];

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
  const [airportDirection, setAirportDirection] = useState<"to" | "from">("to");
  const [region, setRegion] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [selectedHours, setSelectedHours] = useState<number | null>(null);

  // Complex ride state
  const [stops, setStops] = useState<StopPoint[]>([]);
  const [isReturnTrip, setIsReturnTrip] = useState(false);
  const [specialNotes, setSpecialNotes] = useState("");
  const [returnWaitMinutes, setReturnWaitMinutes] = useState(15); // default 15 min (free)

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

  const selectedAirportConfig = airportConfigs.find(a => a.id === selectedAirport);
  const selectedHourlyBlock = hourlyBlocks.find(b => b.hours === selectedHours);

  // Route calculation for standard & complex rides
  const useRouteCalc = rideType === "standard" || rideType === "complex";
  const { route, isLoading: routeLoading } = useRouteCalculation({
    pickup: useRouteCalc ? pickupCoords : null,
    dropoff: useRouteCalc ? (isReturnTrip ? pickupCoords : dropoffCoords) : null,
    mapkitToken: mapkitToken || null,
  });

  // Build pickup time for price calculation
  const pickupTime = useMemo(() => {
    if (!date || !time) return null;
    return new Date(`${date}T${time}:00`);
  }, [date, time]);

  // Server price calculation for hourly rides (zone positioning)
  const hourlyPriceParams = useMemo(() => {
    if (rideType !== "hourly" || !selectedHours || !pickupCoords || !pickupTime) return null;
    return {
      mode: "hourly" as const,
      hourlyDuration: selectedHours,
      pickupTime,
      pickupAddress: pickup,
      pickupLat: pickupCoords.lat,
      pickupLng: pickupCoords.lng,
      isOwnVehicle: false,
    };
  }, [rideType, selectedHours, pickupCoords, pickupTime, pickup]);

  const { data: hourlyServerPrice, isLoading: hourlyPriceLoading } = useServerPriceCalculation(hourlyPriceParams);

  // Server price calculation for airport rides (zone positioning)
  const airportPriceParams = useMemo(() => {
    if (rideType !== "airport" || !selectedAirportConfig || !pickupCoords || !pickupTime) return null;
    return {
      mode: "airport" as const,
      pickupTime,
      pickupAddress: pickup,
      pickupLat: pickupCoords.lat,
      pickupLng: pickupCoords.lng,
      airportBasePrice: selectedAirportConfig.price,
      airportDirection,
      isPremiumCorporate: isPremium,
    };
  }, [rideType, selectedAirportConfig, pickupCoords, pickupTime, pickup, airportDirection, isPremium]);

  const { data: airportServerPrice, isLoading: airportPriceLoading } = useServerPriceCalculation(airportPriceParams as any);

  // Estimate total wait time from stops
  const totalStopWaitMinutes = useMemo(() => {
    return stops.reduce((sum, s) => sum + (s.waitMinutes || 0), 0);
  }, [stops]);

  // Return wait cost: first 15 min free, then €15 per started 15 min block
  const returnWaitCost = useMemo(() => {
    if (!isReturnTrip || returnWaitMinutes <= 15) return 0;
    const billableMinutes = returnWaitMinutes - 15;
    const blocks = Math.ceil(billableMinutes / 15);
    return blocks * 15;
  }, [isReturnTrip, returnWaitMinutes]);

  // Server-side price calculation for standard/complex rides
  const priceParams = useMemo(() => {
    if (!useRouteCalc || !route || !pickupTime) return null;
    // For complex rides, we add extra distance/time estimates for stops
    const extraMinutes = totalStopWaitMinutes;
    const returnMultiplier = isReturnTrip ? 2 : 1;
    return {
      mode: "route" as const,
      distanceKm: route.distance_km * returnMultiplier,
      durationMin: (route.duration_minutes * returnMultiplier) + extraMinutes,
      pickupTime,
      pickupAddress: pickup,
      destinationAddress: isReturnTrip ? pickup : dropoff,
      pickupLat: pickupCoords?.lat,
      pickupLng: pickupCoords?.lng,
      isOwnVehicle: false,
    };
  }, [useRouteCalc, route, pickupTime, pickup, dropoff, pickupCoords, totalStopWaitMinutes, isReturnTrip]);

  const { data: serverPrice, isLoading: priceLoading } = useServerPriceCalculation(priceParams);

  // Calculate airport price with direction multiplier
  const getAirportPrice = (basePrice: number) => {
    let price = basePrice;
    if (airportDirection === "from") price = price * 2.25;
    if (isPremium) price = price * 0.95;
    return Math.round(price * 100) / 100;
  };

  // Determine display price
  const getDisplayPrice = () => {
    if ((rideType === "standard" || rideType === "complex") && serverPrice) {
      let total = serverPrice.totalPrice;
      if (rideType === "complex" && totalStopWaitMinutes > 0) {
        total += totalStopWaitMinutes * 0.75;
      }
      if (rideType === "complex" && returnWaitCost > 0) {
        total += returnWaitCost;
      }
      const isZone1 = serverPrice.zoneInfo?.zoneNumber === 1;
      const minimumPrice = isZone1 ? 80 : 95;
      return Math.max(minimumPrice, total);
    }
    if (rideType === "airport") {
      if (airportServerPrice) {
        return airportServerPrice.totalPrice;
      }
      if (selectedAirportConfig) {
        return getAirportPrice(selectedAirportConfig.price);
      }
      return airportDirection === "from" ? Math.round(175 * 2.25) : 175;
    }
    if (rideType === "hourly" && hourlyServerPrice) {
      return hourlyServerPrice.totalPrice;
    }
    if (rideType === "hourly" && selectedHourlyBlock) {
      return selectedHourlyBlock.price;
    }
    if (rideType === "hourly") return 180;
    return 80;
  };

  const getPriceLabel = () => {
    if (rideType === "airport") return `Premium Airport Service – €${getDisplayPrice().toFixed(0)}`;
    if (rideType === "hourly") return `Chauffeur Per Uur – €${getDisplayPrice().toFixed(0)}`;
    if (rideType === "complex" && serverPrice) {
      return `Complexe Rit – ${formatPrice(getDisplayPrice())}`;
    }
    if (rideType === "standard" && serverPrice) {
      return `Premium Transfer – ${formatPrice(getDisplayPrice())}`;
    }
    if (rideType === "complex") return `Complexe Rit – op maat`;
    return `Premium Transfer – vanaf €80`;
  };

  // Stop management
  const addStop = () => {
    if (stops.length >= 5) return;
    setStops([...stops, { address: "", coords: null, waitMinutes: 0 }]);
  };

  const removeStop = (index: number) => {
    setStops(stops.filter((_, i) => i !== index));
  };

  const updateStop = (index: number, updates: Partial<StopPoint>) => {
    setStops(stops.map((s, i) => i === index ? { ...s, ...updates } : s));
  };

  const createRideMutation = useMutation({
    mutationFn: async () => {
      const stopsData = rideType === "complex" ? stops.filter(s => s.address).map(s => ({
        address: s.address,
        lat: s.coords?.lat,
        lng: s.coords?.lng,
        wait_minutes: s.waitMinutes,
      })) : undefined;

      const { data, error } = await supabase.functions.invoke("create-business-ride", {
        body: {
          ride_type: rideType,
          pickup_location: pickup,
          dropoff_location: rideType === "airport" ? selectedAirportConfig?.name : (isReturnTrip && rideType === "complex" ? pickup : dropoff),
          pickup_time: `${date}T${time}:00`,
          passengers: parseInt(passengers),
          flight_number: flightNumber || undefined,
          airport_config_id: selectedAirport || undefined,
          airport_direction: rideType === "airport" ? airportDirection : undefined,
          hourly_hours: rideType === "hourly" ? selectedHours : undefined,
          hourly_price: rideType === "hourly" ? getDisplayPrice() : undefined,
          region: region || undefined,
          pickup_lat: pickupCoords?.lat,
          pickup_lng: pickupCoords?.lng,
          dropoff_lat: isReturnTrip && rideType === "complex" ? pickupCoords?.lat : dropoffCoords?.lat,
          dropoff_lng: isReturnTrip && rideType === "complex" ? pickupCoords?.lng : dropoffCoords?.lng,
          estimated_distance_km: route?.distance_km ? (isReturnTrip ? route.distance_km * 2 : route.distance_km) : undefined,
          estimated_duration_minutes: route?.duration_minutes
            ? (isReturnTrip ? route.duration_minutes * 2 : route.duration_minutes) + totalStopWaitMinutes + (isReturnTrip ? returnWaitMinutes : 0)
            : undefined,
          calculated_price: (rideType === "standard" || rideType === "complex") && serverPrice
            ? getDisplayPrice()
            : rideType === "airport" && airportServerPrice
            ? getDisplayPrice()
            : undefined,
          // Complex ride extras
          stops: stopsData,
          is_return_trip: rideType === "complex" ? isReturnTrip : undefined,
          return_wait_minutes: rideType === "complex" && isReturnTrip ? returnWaitMinutes : undefined,
          return_wait_cost: rideType === "complex" && isReturnTrip ? returnWaitCost : undefined,
          special_notes: specialNotes || undefined,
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
    if (rideType === "complex" && (!pickup || !pickupCoords)) return false;
    if (rideType === "complex" && !isReturnTrip && (!dropoff || !dropoffCoords)) return false;
    if (rideType === "airport" && !selectedAirport) return false;
    if (rideType === "hourly" && (!pickup || !selectedHours)) return false;
    return true;
  };

  const isCalculating = routeLoading || priceLoading || hourlyPriceLoading || airportPriceLoading;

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
            <Button onClick={() => { setConfirmed(false); setRideType(null); setPickupCoords(null); setDropoffCoords(null); setPickup(""); setDropoff(""); setStops([]); setIsReturnTrip(false); setSpecialNotes(""); setSelectedHours(null); }} variant="outline">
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
                  {rideType === "hourly" && selectedHourlyBlock && (
                    <p className="text-sm text-muted-foreground">
                      {selectedHourlyBlock.hours} uur chauffeurservice • Extra uren à €85/u
                    </p>
                  )}
                  {rideType === "complex" && (
                    <p className="text-sm text-muted-foreground">
                      Meerdere stops, retourrit & wachttijden • Prijs op maat berekend
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {rideType === "airport" && (
                    <div className="space-y-4">
                      {/* Direction toggle */}
                      <div className="rounded-lg border p-4 space-y-3">
                        <Label className="text-sm font-medium">Richting</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setAirportDirection("to")}
                            className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                              airportDirection === "to"
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <Plane className="h-5 w-5" />
                            <span className="text-sm font-medium">Naar de luchthaven</span>
                            <span className="text-xs text-muted-foreground">Afzetten</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setAirportDirection("from")}
                            className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                              airportDirection === "from"
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <Plane className="h-5 w-5 rotate-180" />
                            <span className="text-sm font-medium">Van de luchthaven</span>
                            <span className="text-xs text-muted-foreground">Ophalen (2,25×)</span>
                          </button>
                        </div>
                      </div>

                      {/* Airport selection */}
                      <div className="space-y-2">
                        <Label>Luchthaven</Label>
                        <Select value={selectedAirport} onValueChange={setSelectedAirport}>
                          <SelectTrigger><SelectValue placeholder="Selecteer luchthaven" /></SelectTrigger>
                          <SelectContent>
                            {airportConfigs.map(a => (
                              <SelectItem key={a.id} value={a.id}>
                                ✈ {a.name} – €{getAirportPrice(a.price).toFixed(0)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>{rideType === "airport" ? (airportDirection === "from" ? "Afleveradres" : "Ophaallocatie") : "Ophaallocatie"}</Label>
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

                  {/* Complex ride: intermediate stops */}
                  {rideType === "complex" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">Tussenstops</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addStop}
                          disabled={stops.length >= 5}
                          className="gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Stop toevoegen
                        </Button>
                      </div>
                      {stops.map((stop, index) => (
                        <Card key={index} className="bg-muted/30 border-dashed">
                          <CardContent className="p-3 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-primary bg-primary/10 rounded-full h-5 w-5 flex items-center justify-center shrink-0">
                                {index + 1}
                              </span>
                              <div className="flex-1">
                                <AddressAutocomplete
                                  value={stop.address}
                                  onChange={(val) => updateStop(index, { address: val })}
                                  onSelect={(address, lat, lng) => {
                                    updateStop(index, {
                                      address,
                                      coords: lat && lng ? { lat, lng } : null,
                                    });
                                  }}
                                  placeholder={`Tussenstop ${index + 1}`}
                                  variant="pickup"
                                />
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                                onClick={() => removeStop(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="flex items-center gap-2 pl-7">
                              <Label className="text-xs text-muted-foreground whitespace-nowrap">Wachttijd:</Label>
                              <Select
                                value={stop.waitMinutes.toString()}
                                onValueChange={(val) => updateStop(index, { waitMinutes: parseInt(val) })}
                              >
                                <SelectTrigger className="h-8 w-32 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="0">Geen</SelectItem>
                                  <SelectItem value="5">5 min</SelectItem>
                                  <SelectItem value="10">10 min</SelectItem>
                                  <SelectItem value="15">15 min</SelectItem>
                                  <SelectItem value="30">30 min</SelectItem>
                                  <SelectItem value="45">45 min</SelectItem>
                                  <SelectItem value="60">1 uur</SelectItem>
                                  <SelectItem value="90">1,5 uur</SelectItem>
                                  <SelectItem value="120">2 uur</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                      {stops.length === 0 && (
                        <p className="text-xs text-muted-foreground italic">Geen tussenstops – voeg er toe indien nodig</p>
                      )}
                    </div>
                  )}

                  {/* Complex ride: return trip toggle */}
                  {rideType === "complex" && (
                    <div className="rounded-lg border p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <RotateCcw className="h-5 w-5 text-primary" />
                          <div>
                            <p className="text-sm font-medium">Retourrit</p>
                            <p className="text-xs text-muted-foreground">Chauffeur wacht en brengt u terug naar ophaallocatie</p>
                          </div>
                        </div>
                        <Switch checked={isReturnTrip} onCheckedChange={setIsReturnTrip} />
                      </div>
                      {isReturnTrip && (
                        <div className="space-y-2 pl-8 border-t border-border pt-3">
                          <Label className="text-sm">Geschatte wachttijd op bestemming</Label>
                          <Select value={returnWaitMinutes.toString()} onValueChange={(val) => setReturnWaitMinutes(parseInt(val))}>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="15">15 min (gratis)</SelectItem>
                              <SelectItem value="30">30 min (+€15)</SelectItem>
                              <SelectItem value="45">45 min (+€30)</SelectItem>
                              <SelectItem value="60">1 uur (+€45)</SelectItem>
                              <SelectItem value="90">1,5 uur (+€75)</SelectItem>
                              <SelectItem value="120">2 uur (+€105)</SelectItem>
                              <SelectItem value="180">3 uur (+€165)</SelectItem>
                              <SelectItem value="240">4 uur (+€225)</SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground">
                            Eerste kwartier gratis • Daarna €15 per aangevangen kwartier
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {(rideType === "standard" || (rideType === "complex" && !isReturnTrip)) && (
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

                  {rideType === "hourly" && (
                    <div className="space-y-4">
                      <Label>Kies uw tijdsblok</Label>
                      <div className="grid grid-cols-3 gap-3">
                        {hourlyBlocks.map(block => (
                          <button
                            key={block.hours}
                            type="button"
                            onClick={() => setSelectedHours(block.hours)}
                            className={`flex flex-col items-center gap-1.5 p-4 rounded-lg border-2 transition-all ${
                              selectedHours === block.hours
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <Clock className="h-5 w-5" />
                            <span className="text-sm font-semibold">{block.hours} uur</span>
                            <span className="text-xs text-muted-foreground">€{block.price}</span>
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">Extra uren worden à €85/u aangerekend</p>
                    </div>
                  )}

                  {rideType === "hourly" && (
                    <div className="space-y-2">
                      <Label>Regio (indicatie)</Label>
                      <Input value={region} onChange={e => setRegion(e.target.value)} placeholder="Bv. Antwerpen, Brussel..." />
                    </div>
                  )}

                  {/* Hourly price breakdown with zone positioning */}
                  {rideType === "hourly" && hourlyServerPrice && selectedHourlyBlock && (
                    <Card className="bg-muted/50 border-dashed">
                      <CardContent className="p-4 space-y-1.5 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Chauffeurservice ({selectedHourlyBlock.hours} uur)</span>
                          <span>{formatPrice(hourlyServerPrice.basePrice)}</span>
                        </div>
                        {hourlyServerPrice.zonePositioningFee > 0 && (
                          <div className="flex justify-between text-muted-foreground">
                            <span>Positionering ({hourlyServerPrice.zoneInfo?.zoneName})</span>
                            <span>{formatPrice(hourlyServerPrice.zonePositioningFee)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-semibold text-foreground border-t border-border pt-2 mt-2">
                          <span>Totaal</span>
                          <span>{formatPrice(hourlyServerPrice.totalPrice)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                  {rideType === "hourly" && hourlyPriceLoading && pickupCoords && selectedHours && (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Prijs berekenen...</span>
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

                  {(rideType === "standard" || rideType === "complex") && (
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

                  {/* Special notes for complex rides */}
                  {rideType === "complex" && (
                    <div className="space-y-2">
                      <Label>Bijzondere wensen (optioneel)</Label>
                      <Textarea
                        value={specialNotes}
                        onChange={e => setSpecialNotes(e.target.value)}
                        placeholder="Bv. kinderzitje nodig, extra bagage, VIP-ontvangst, naambord..."
                        className="min-h-[80px]"
                      />
                    </div>
                  )}

                  {isPremium && rideType === "airport" && (
                    <p className="text-sm text-primary">✓ Corporate Premium: -5% luchthaventarief toegepast</p>
                  )}

                  {/* Airport price breakdown with zone positioning */}
                  {rideType === "airport" && airportServerPrice && selectedAirportConfig && (
                    <Card className="bg-muted/50 border-dashed">
                      <CardContent className="p-4 space-y-1.5 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                          <span>
                            {selectedAirportConfig.name} ({airportDirection === "from" ? "ophalen 2,25×" : "afzetten"})
                            {isPremium ? " incl. -5%" : ""}
                          </span>
                          <span>{formatPrice(airportServerPrice.basePrice)}</span>
                        </div>
                        {airportServerPrice.zonePositioningFee > 0 && (
                          <div className="flex justify-between text-muted-foreground">
                            <span>Positionering ({airportServerPrice.zoneInfo?.zoneName})</span>
                            <span>{formatPrice(airportServerPrice.zonePositioningFee)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-semibold text-foreground border-t border-border pt-2 mt-2">
                          <span>Totaal</span>
                          <span>{formatPrice(airportServerPrice.totalPrice)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                  {rideType === "airport" && airportPriceLoading && pickupCoords && selectedAirport && (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Prijs berekenen...</span>
                    </div>
                  )}

                  {/* Route & Price Info Card */}
                  {(rideType === "standard" || rideType === "complex") && (route || isCalculating) && (
                    <Card className="bg-muted/50 border-dashed">
                      <CardContent className="p-4 space-y-3">
                        {isCalculating ? (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-sm">Route & prijs berekenen...</span>
                          </div>
                        ) : route && (
                          <>
                            <div className="flex items-center gap-4 text-sm flex-wrap">
                              <div className="flex items-center gap-1.5">
                                <Route className="h-4 w-4 text-primary" />
                                <span className="font-medium">
                                  {isReturnTrip ? `${(route.distance_km * 2).toFixed(1)} km (retour)` : `${route.distance_km} km`}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Timer className="h-4 w-4 text-primary" />
                                <span className="font-medium">
                                  ~{isReturnTrip ? route.duration_minutes * 2 : route.duration_minutes} min rijtijd
                                </span>
                              </div>
                              {totalStopWaitMinutes > 0 && (
                                <div className="flex items-center gap-1.5">
                                  <Clock className="h-4 w-4 text-primary" />
                                  <span className="font-medium">+{totalStopWaitMinutes} min wachttijd</span>
                                </div>
                              )}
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
                                  <span>Afstand ({isReturnTrip ? (route.distance_km * 2).toFixed(1) : route.distance_km} km)</span>
                                  <span>{formatPrice(serverPrice.distancePrice)}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                  <span>Tijd ({isReturnTrip ? route.duration_minutes * 2 : route.duration_minutes} min)</span>
                                  <span>{formatPrice(serverPrice.timePrice)}</span>
                                </div>
                                {totalStopWaitMinutes > 0 && (
                                  <div className="flex justify-between text-muted-foreground">
                                    <span>Wachttijd stops ({totalStopWaitMinutes} min à €0,75)</span>
                                    <span>{formatPrice(totalStopWaitMinutes * 0.75)}</span>
                                  </div>
                                )}
                                {isReturnTrip && returnWaitMinutes > 0 && (
                                  <div className="flex justify-between text-muted-foreground">
                                    <span>
                                      Wachttijd retour ({returnWaitMinutes} min
                                      {returnWaitMinutes <= 15 ? " – gratis" : ""})
                                    </span>
                                    <span>{returnWaitCost > 0 ? formatPrice(returnWaitCost) : "€0,00"}</span>
                                  </div>
                                )}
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
                                    <span>Luchthaventoeslag</span>
                                    <span>{formatPrice(serverPrice.airportSurcharge)}</span>
                                  </div>
                                )}
                                {serverPrice.minimumFareApplied && (
                                  <p className="text-xs text-muted-foreground italic">Minimumtarief toegepast</p>
                                )}
                                {getDisplayPrice() <= 95 && serverPrice.totalPrice < getDisplayPrice() && (
                                  <p className="text-xs text-muted-foreground italic">Zakelijk minimumtarief €{serverPrice.zoneInfo?.zoneNumber === 1 ? '80' : '95'} toegepast</p>
                                )}
                                <div className="flex justify-between font-semibold text-foreground border-t border-border pt-2 mt-2">
                                  <span>Totaal</span>
                                  <span>{formatPrice(getDisplayPrice())}</span>
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Complex ride summary */}
                  {rideType === "complex" && (stops.length > 0 || isReturnTrip) && (
                    <Card className="bg-primary/5 border-primary/20">
                      <CardContent className="p-4">
                        <p className="text-sm font-medium mb-2">Uw route</p>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3 text-green-500 shrink-0" />
                            <span className="truncate">{pickup || "Ophaallocatie"}</span>
                          </div>
                          {stops.filter(s => s.address).map((stop, i) => (
                            <div key={i} className="flex items-center gap-2 pl-1">
                              <div className="h-3 w-3 flex items-center justify-center shrink-0">
                                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                              </div>
                              <span className="truncate">
                                {stop.address}
                                {stop.waitMinutes > 0 && ` (${stop.waitMinutes} min wachten)`}
                              </span>
                            </div>
                          ))}
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3 text-red-500 shrink-0" />
                            <span className="truncate">
                              {isReturnTrip ? `${pickup || "Ophaallocatie"} (retour)` : (dropoff || "Bestemming")}
                            </span>
                          </div>
                        </div>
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
                    {((rideType === "standard" || rideType === "complex") && serverPrice) || (rideType === "hourly" && hourlyServerPrice) || (rideType === "airport" && airportServerPrice)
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
                  <Route className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Complexe routes</p>
                    <p className="text-xs text-muted-foreground">Meerdere stops, retourritten en wachttijden op maat</p>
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