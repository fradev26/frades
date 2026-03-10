import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calculator, Clock, TrendingUp, AlertTriangle, CheckCircle, Loader2, Route, Building2, Layers, Plane, Car } from "lucide-react";
import { calculateAdvancedPrice, ExtendedPricingConfig, formatPrice, formatPercent } from "@/lib/advancedPricing";
import { PricingZone } from "@/hooks/usePricingZones";
import { useActiveHubLocations } from "@/hooks/useHubLocations";
import { useActiveZonePricingTiers } from "@/hooks/useZonePricingTiers";
import { useRouteCalculation } from "@/hooks/useRouteCalculation";
import { useMapKitToken } from "@/hooks/useMapKitToken";
import { useServerPriceCalculation } from "@/hooks/useServerPriceCalculation";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";

interface Coordinates {
  lat: number;
  lng: number;
}

interface PricingSimulatorProps {
  pricing: ExtendedPricingConfig;
  zones: PricingZone[];
}

const AIRPORT_PRESETS = [
  { name: "Brussels Airport (Zaventem)", price: 145 },
  { name: "Charleroi Airport", price: 195 },
  { name: "Antwerpen Luchthaven", price: 145 },
  { name: "Eindhoven Airport", price: 195 },
  { name: "Düsseldorf Airport", price: 350 },
  { name: "Lille Airport", price: 195 },
  { name: "Amsterdam Schiphol", price: 395 },
  { name: "Paris CDG", price: 595 },
];

const HOURLY_PRESETS = [2, 3, 4, 6, 8, 10];

export function PricingSimulator({ pricing, zones }: PricingSimulatorProps) {
  const [mode, setMode] = useState<"route" | "hourly" | "airport">("route");

  // Route state
  const [pickupAddress, setPickupAddress] = useState("Gent Centrum");
  const [destinationAddress, setDestinationAddress] = useState("Brussels Airport");
  const [pickupCoords, setPickupCoords] = useState<Coordinates | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<Coordinates | null>(null);
  const [pickupTime, setPickupTime] = useState(() => new Date().toISOString().slice(0, 16));
  const [surgeMultiplier, setSurgeMultiplier] = useState(1.0);

  // Hourly state
  const [hourlyDuration, setHourlyDuration] = useState(2);
  const [isOwnVehicle, setIsOwnVehicle] = useState(false);

  // Airport state
  const [selectedAirport, setSelectedAirport] = useState(AIRPORT_PRESETS[0].name);
  const [airportDirection, setAirportDirection] = useState<"to" | "from">("to");

  // Fetch data
  const { data: hubs = [] } = useActiveHubLocations();
  const { data: zoneTiers = [] } = useActiveZonePricingTiers();
  const { data: mapkitToken } = useMapKitToken();

  const { route, isLoading: routeLoading, error: routeError } = useRouteCalculation({
    pickup: pickupCoords,
    dropoff: destinationCoords,
    mapkitToken,
  });

  const distance = route?.distance_km ?? 15;
  const duration = route?.duration_minutes ?? 25;

  // Server price for comparison (hourly & airport modes)
  const airportPreset = AIRPORT_PRESETS.find(a => a.name === selectedAirport);
  const serverParams = mode === "hourly" ? {
    mode: "hourly" as const,
    hourlyDuration,
    isOwnVehicle,
    pickupTime: new Date(pickupTime),
    pickupLat: pickupCoords?.lat,
    pickupLng: pickupCoords?.lng,
    pickupAddress,
  } : mode === "airport" ? {
    mode: "airport" as const,
    airportBasePrice: airportPreset?.price || 145,
    airportDirection,
    pickupTime: new Date(pickupTime),
    pickupLat: pickupCoords?.lat,
    pickupLng: pickupCoords?.lng,
    pickupAddress,
  } : mode === "route" && pickupCoords && destinationCoords ? {
    mode: "route" as const,
    distanceKm: distance,
    durationMin: duration,
    pickupTime: new Date(pickupTime),
    pickupAddress,
    destinationAddress,
    pickupLat: pickupCoords?.lat,
    pickupLng: pickupCoords?.lng,
  } : null;

  const { data: serverPrice, isLoading: serverLoading } = useServerPriceCalculation(serverParams);

  // Client-side breakdown for route mode (with profitability analysis)
  const breakdown = mode === "route" ? calculateAdvancedPrice({
    distanceKm: distance,
    durationMin: duration,
    pricing,
    pickupTime: new Date(pickupTime),
    pickupAddress,
    destinationAddress,
    pickupLat: pickupCoords?.lat,
    pickupLng: pickupCoords?.lng,
    dropoffLat: destinationCoords?.lat,
    dropoffLng: destinationCoords?.lng,
    zones: zones.map(z => ({
      ...z,
      center_lat: z.center_lat ?? undefined,
      center_lng: z.center_lng ?? undefined,
      radius_km: z.radius_km ?? undefined,
      demand_score: z.demand_score ?? undefined,
      supply_score: z.supply_score ?? undefined,
      multiplier: z.multiplier ?? undefined,
      new_ride_probability: z.new_ride_probability ?? undefined,
      is_active: z.is_active ?? undefined,
    })) as any,
    currentSurgeMultiplier: surgeMultiplier,
    hubs,
    zoneTiers,
  }) : null;

  const handlePickupSelect = (address: string, lat?: number, lng?: number) => {
    setPickupAddress(address);
    if (lat !== undefined && lng !== undefined) setPickupCoords({ lat, lng });
  };

  const handleDestinationSelect = (address: string, lat?: number, lng?: number) => {
    setDestinationAddress(address);
    if (lat !== undefined && lng !== undefined) setDestinationCoords({ lat, lng });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          Prijssimulator
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={mode} onValueChange={(v) => setMode(v as any)} className="mb-6">
          <TabsList>
            <TabsTrigger value="route" className="flex items-center gap-2">
              <Route className="h-4 w-4" />
              Route
            </TabsTrigger>
            <TabsTrigger value="hourly" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Per Uur
            </TabsTrigger>
            <TabsTrigger value="airport" className="flex items-center gap-2">
              <Plane className="h-4 w-4" />
              Luchthaven
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground">Parameters</h4>

            {/* Pickup address (shared) */}
            <div className="space-y-2">
              <Label className="text-sm">Ophaallocatie</Label>
              <AddressAutocomplete
                value={pickupAddress}
                onChange={setPickupAddress}
                onSelect={handlePickupSelect}
                placeholder="bv. Gent Centrum"
                variant="pickup"
              />
            </div>

            {/* Route-specific inputs */}
            {mode === "route" && (
              <>
                <div className="space-y-2">
                  <Label className="text-sm">Bestemming</Label>
                  <AddressAutocomplete
                    value={destinationAddress}
                    onChange={setDestinationAddress}
                    onSelect={handleDestinationSelect}
                    placeholder="bv. Brussels Airport"
                    variant="destination"
                  />
                </div>

                {routeLoading ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-secondary/50 rounded-lg">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Route berekenen...</span>
                  </div>
                ) : route ? (
                  <RouteInfo route={route} distance={distance} duration={duration} breakdown={breakdown} />
                ) : pickupCoords && destinationCoords ? (
                  routeError ? (
                    <div className="flex items-center gap-2 text-sm text-destructive p-3 bg-destructive/10 rounded-lg">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Fout bij routeberekening</span>
                    </div>
                  ) : null
                ) : (
                  <div className="p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
                    <p>Selecteer ophaallocatie en bestemming uit suggesties.</p>
                  </div>
                )}
              </>
            )}

            {/* Hourly-specific inputs */}
            {mode === "hourly" && (
              <>
                <div className="space-y-2">
                  <Label className="text-sm">Aantal uren</Label>
                  <div className="flex flex-wrap gap-2">
                    {HOURLY_PRESETS.map(h => (
                      <button
                        key={h}
                        onClick={() => setHourlyDuration(h)}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                          hourlyDuration === h
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                        }`}
                      >
                        {h}u
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch checked={isOwnVehicle} onCheckedChange={setIsOwnVehicle} />
                  <Label className="text-sm flex items-center gap-2">
                    <Car className="h-4 w-4" />
                    Eigen voertuig (chauffeur only)
                  </Label>
                </div>
              </>
            )}

            {/* Airport-specific inputs */}
            {mode === "airport" && (
              <>
                <div className="space-y-2">
                  <Label className="text-sm">Luchthaven</Label>
                  <Select value={selectedAirport} onValueChange={setSelectedAirport}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {AIRPORT_PRESETS.map(a => (
                        <SelectItem key={a.name} value={a.name}>
                          {a.name} — €{a.price}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Richting</Label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setAirportDirection("to")}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        airportDirection === "to"
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                      }`}
                    >
                      Naar luchthaven
                    </button>
                    <button
                      onClick={() => setAirportDirection("from")}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        airportDirection === "from"
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                      }`}
                    >
                      Vanaf luchthaven (×2,25)
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Shared: pickup time */}
            <div className="space-y-2">
              <Label htmlFor="sim_time" className="text-sm">Ophaaltijd</Label>
              <Input
                id="sim_time"
                type="datetime-local"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
              />
            </div>

            {mode === "route" && pricing.surge_enabled && (
              <div className="space-y-2">
                <Label htmlFor="sim_surge" className="text-sm">Surge multiplier</Label>
                <Input
                  id="sim_surge"
                  type="number"
                  step="0.1"
                  min={pricing.min_surge_multiplier || 1}
                  max={pricing.max_surge_multiplier || 2.5}
                  value={surgeMultiplier}
                  onChange={(e) => setSurgeMultiplier(parseFloat(e.target.value) || 1)}
                />
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground">
              {mode === "route" ? "Prijsberekening (client)" : "Serverprijs"}
            </h4>

            {mode === "route" && breakdown ? (
              <RouteBreakdown breakdown={breakdown} distance={distance} duration={duration} pricing={pricing} />
            ) : (
              <ServerPriceDisplay price={serverPrice} loading={serverLoading} mode={mode} />
            )}

            {/* Server comparison for route mode */}
            {mode === "route" && serverPrice && (
              <div className="p-3 rounded-lg bg-secondary/50 text-sm space-y-1">
                <p className="text-muted-foreground font-medium">Server vergelijking</p>
                <div className="flex justify-between">
                  <span>Serverprijs (incl. BTW)</span>
                  <span className="font-bold text-primary">{formatPrice(serverPrice.totalPrice)}</span>
                </div>
                {breakdown && Math.abs(serverPrice.totalPrice - breakdown.totalPrice) > 0.5 && (
                  <div className="flex items-center gap-1 text-xs text-warning">
                    <AlertTriangle className="h-3 w-3" />
                    <span>Verschil: {formatPrice(Math.abs(serverPrice.totalPrice - breakdown.totalPrice))}</span>
                  </div>
                )}
              </div>
            )}

            {/* Profitability Analysis (route mode only) */}
            {mode === "route" && breakdown && (
              <ProfitabilitySection breakdown={breakdown} />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Sub-components ───

function RouteInfo({ route, distance, duration, breakdown }: any) {
  return (
    <div className="p-3 bg-secondary/50 rounded-lg space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Route className="h-4 w-4 text-primary" />
        <span>Route berekend</span>
        {route.is_estimate && <Badge variant="outline" className="text-xs">Schatting</Badge>}
      </div>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-muted-foreground">Afstand</p>
          <p className="font-medium">{distance.toFixed(1)} km</p>
        </div>
        <div>
          <p className="text-muted-foreground">Duur</p>
          <p className="font-medium">{Math.round(duration)} min</p>
        </div>
      </div>
      {breakdown?.zoneInfo?.hub && (
        <div className="pt-2 border-t border-border/50">
          <div className="flex items-center gap-2 text-sm">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Hub:</span>
            <span className="font-medium">{breakdown.zoneInfo.hub.name}</span>
            <span className="text-muted-foreground">({breakdown.zoneInfo.distanceToHub.toFixed(1)} km)</span>
          </div>
          {breakdown.zoneInfo.zone && (
            <div className="flex items-center gap-2 text-sm mt-1">
              <Layers className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Zone:</span>
              <Badge variant={breakdown.requiresQuote ? "destructive" : "secondary"}>
                {breakdown.zoneInfo.zone.zone_name}
              </Badge>
              {breakdown.zonePositioningFee > 0 && (
                <span className="text-primary font-medium">+€{breakdown.zonePositioningFee.toFixed(2)}</span>
              )}
              {breakdown.requiresQuote && (
                <span className="text-destructive text-xs">(offerte vereist)</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RouteBreakdown({ breakdown, distance, duration, pricing }: any) {
  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between">
        <span className="text-muted-foreground">Startprijs</span>
        <span>{formatPrice(breakdown.basePrice)}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted-foreground">Afstand ({distance.toFixed(1)}km × €{(pricing.price_per_km || 0).toFixed(2)})</span>
        <span>{formatPrice(breakdown.distancePrice)}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted-foreground">Tijd ({Math.round(duration)}min × €{(pricing.price_per_minute || 0).toFixed(2)})</span>
        <span>{formatPrice(breakdown.timePrice)}</span>
      </div>
      {breakdown.etaDiscountApplied && breakdown.etaDiscountAmount > 0 && (
        <div className="flex justify-between text-green-600">
          <span>ETA korting</span>
          <span>-{formatPrice(breakdown.etaDiscountAmount)}</span>
        </div>
      )}
      {breakdown.zonePositioningFee > 0 && (
        <div className="flex justify-between text-primary">
          <span>Zone positioneringskost</span>
          <span>+{formatPrice(breakdown.zonePositioningFee)}</span>
        </div>
      )}
      {breakdown.waitingCost > 0 && (
        <div className="flex justify-between text-warning">
          <span>Wachttijd ({breakdown.billableWaitingMinutes}min)</span>
          <span>+{formatPrice(breakdown.waitingCost)}</span>
        </div>
      )}
      {breakdown.repositioningCost > 0 && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Repositionering</span>
          <span>{formatPrice(breakdown.repositioningCost)}</span>
        </div>
      )}
      {breakdown.combinedMultiplier !== 1 && (
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Multipliers</span>
          <Badge variant="secondary">×{breakdown.combinedMultiplier.toFixed(2)}</Badge>
        </div>
      )}
      <div className="flex justify-between pt-2 border-t">
        <span className="text-muted-foreground">Subtotaal</span>
        <span className="font-medium">{formatPrice(breakdown.subtotal)}</span>
      </div>
      {breakdown.surchargesApplied.length > 0 && (
        <div className="space-y-1 pt-2">
          {breakdown.surchargesApplied.map((s: string, i: number) => (
            <div key={i} className="flex justify-between text-xs">
              <span className="text-muted-foreground">{s}</span>
            </div>
          ))}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Toeslagen totaal</span>
            <span>+{formatPrice(breakdown.totalSurcharges)}</span>
          </div>
        </div>
      )}
      {breakdown.airportDirection && (
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted-foreground">Luchthaven richting</span>
          <Badge variant="outline">
            {breakdown.airportDirection === 'to' ? 'Naar' : breakdown.airportDirection === 'from' ? 'Vanaf' : 'Intern'}
          </Badge>
        </div>
      )}
      {breakdown.minimumFareApplied && (
        <div className="flex justify-between items-center pt-2 border-t">
          <span className="text-warning">Minimum tarief toegepast</span>
          <Badge variant="secondary">{formatPrice(breakdown.minimumFareAmount)}</Badge>
        </div>
      )}
      <div className="flex justify-between pt-2 border-t text-lg font-bold">
        <span>Totaalprijs</span>
        <span className="text-primary">{formatPrice(breakdown.totalPrice)}</span>
      </div>
    </div>
  );
}

function ServerPriceDisplay({ price, loading, mode }: { price: any; loading: boolean; mode: string }) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-4">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Prijs berekenen...</span>
      </div>
    );
  }
  if (!price) {
    return (
      <div className="p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
        Selecteer een ophaallocatie om de prijs te berekenen.
      </div>
    );
  }

  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between">
        <span className="text-muted-foreground">Basisprijs</span>
        <span>{formatPrice(price.basePrice)}</span>
      </div>
      {price.zonePositioningFee > 0 && (
        <div className="flex justify-between text-primary">
          <span>Zone positionering</span>
          <span>+{formatPrice(price.zonePositioningFee)}</span>
        </div>
      )}
      {price.etaDiscountApplied && price.etaDiscountAmount > 0 && (
        <div className="flex justify-between text-green-600">
          <span>ETA korting</span>
          <span>-{formatPrice(price.etaDiscountAmount)}</span>
        </div>
      )}
      {price.airportSurcharge > 0 && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Luchthaven toeslag</span>
          <span>+{formatPrice(price.airportSurcharge)}</span>
        </div>
      )}
      {price.nightSurcharge > 0 && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Nachttoeslag</span>
          <span>+{formatPrice(price.nightSurcharge)}</span>
        </div>
      )}
      {price.weekendSurcharge > 0 && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Weekendtoeslag</span>
          <span>+{formatPrice(price.weekendSurcharge)}</span>
        </div>
      )}
      {price.waitingCost > 0 && (
        <div className="flex justify-between text-warning">
          <span>Wachttijd ({price.waitingBillableMinutes}min)</span>
          <span>+{formatPrice(price.waitingCost)}</span>
        </div>
      )}
      {price.surchargesApplied?.length > 0 && (
        <div className="space-y-1 pt-1">
          {price.surchargesApplied.map((s: string, i: number) => (
            <div key={i} className="text-xs text-muted-foreground">{s}</div>
          ))}
        </div>
      )}
      {price.zoneInfo && (
        <div className="pt-2 border-t text-xs space-y-1">
          {price.zoneInfo.hubName && (
            <div className="flex items-center gap-1">
              <Building2 className="h-3 w-3 text-muted-foreground" />
              <span className="text-muted-foreground">Hub: {price.zoneInfo.hubName}</span>
              <span className="text-muted-foreground">({price.zoneInfo.distanceToHub} km)</span>
            </div>
          )}
          {price.zoneInfo.zoneName && (
            <div className="flex items-center gap-1">
              <Layers className="h-3 w-3 text-muted-foreground" />
              <Badge variant="secondary" className="text-xs">{price.zoneInfo.zoneName}</Badge>
            </div>
          )}
        </div>
      )}
      {price.hourlyBlockUsed && (
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Uurblok</span>
          <Badge variant="outline">{price.hourlyBlockUsed}</Badge>
        </div>
      )}
      {price.minimumFareApplied && (
        <div className="flex justify-between items-center pt-2 border-t">
          <span className="text-warning text-xs">Minimum tarief toegepast</span>
        </div>
      )}
      {price.totalPriceExclVat != null && (
        <div className="flex justify-between pt-2 border-t">
          <span className="text-muted-foreground">Subtotaal excl. BTW</span>
          <span className="font-medium">{formatPrice(price.totalPriceExclVat)}</span>
        </div>
      )}
      {price.vatAmount != null && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">BTW ({price.vatRate || 6}%)</span>
          <span>+{formatPrice(price.vatAmount)}</span>
        </div>
      )}
      <div className="flex justify-between pt-2 border-t text-lg font-bold">
        <span>Totaalprijs incl. BTW</span>
        <span className="text-primary">{formatPrice(price.totalPrice)}</span>
      </div>
      {price.requiresQuote && (
        <div className="flex items-center gap-2 text-destructive text-sm pt-1">
          <AlertTriangle className="h-4 w-4" />
          <span>Offerte vereist</span>
        </div>
      )}
    </div>
  );
}

function ProfitabilitySection({ breakdown }: { breakdown: any }) {
  return (
    <div className="pt-4 border-t space-y-3">
      <h4 className="font-medium text-sm text-muted-foreground flex items-center gap-2">
        <TrendingUp className="h-4 w-4" />
        Rendementsanalyse
      </h4>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="p-3 rounded-lg bg-secondary/50">
          <p className="text-muted-foreground text-xs">Operationele kost</p>
          <p className="font-medium">{formatPrice(breakdown.totalOperationalCost)}</p>
        </div>
        <div className="p-3 rounded-lg bg-secondary/50">
          <p className="text-muted-foreground text-xs">Bruto winst</p>
          <p className="font-medium">{formatPrice(breakdown.grossProfit)}</p>
        </div>
        <div className={`p-3 rounded-lg ${breakdown.meetsTargets ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
          <p className="text-muted-foreground text-xs">Marge</p>
          <p className={`font-medium ${breakdown.meetsTargets ? 'text-green-600' : 'text-destructive'}`}>
            {formatPercent(breakdown.businessMarginPercent)}
          </p>
        </div>
        <div className={`p-3 rounded-lg ${breakdown.meetsTargets ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
          <p className="text-muted-foreground text-xs">Chauffeur €/uur</p>
          <p className={`font-medium ${breakdown.meetsTargets ? 'text-green-600' : 'text-destructive'}`}>
            {formatPrice(breakdown.driverRevenuePerHour)}
          </p>
        </div>
      </div>
      {breakdown.deadMileagePercent > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Dead mileage:</span>
          <Badge variant={breakdown.deadMileagePercent > 40 ? "destructive" : "secondary"}>
            {formatPercent(breakdown.deadMileagePercent)}
          </Badge>
        </div>
      )}
      {breakdown.warnings.length > 0 && (
        <div className="p-3 rounded-lg bg-destructive/10 space-y-1">
          {breakdown.warnings.map((w: string, i: number) => (
            <div key={i} className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}
      {breakdown.meetsTargets && breakdown.warnings.length === 0 && (
        <div className="p-3 rounded-lg bg-green-500/10 flex items-center gap-2 text-sm text-green-600">
          <CheckCircle className="h-4 w-4" />
          <span>Alle rendementstargets behaald</span>
        </div>
      )}
    </div>
  );
}
