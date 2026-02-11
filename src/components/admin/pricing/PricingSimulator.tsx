import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calculator, Clock, TrendingUp, AlertTriangle, CheckCircle, Loader2, Route, Building2, Layers } from "lucide-react";
import { calculateAdvancedPrice, ExtendedPricingConfig, formatPrice, formatPercent } from "@/lib/advancedPricing";
import { PricingZone } from "@/hooks/usePricingZones";
import { useActiveHubLocations } from "@/hooks/useHubLocations";
import { useActiveZonePricingTiers } from "@/hooks/useZonePricingTiers";
import { useRouteCalculation } from "@/hooks/useRouteCalculation";
import { useMapKitToken } from "@/hooks/useMapKitToken";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";

interface Coordinates {
  lat: number;
  lng: number;
}

interface PricingSimulatorProps {
  pricing: ExtendedPricingConfig;
  zones: PricingZone[];
}

export function PricingSimulator({ pricing, zones }: PricingSimulatorProps) {
  const [pickupAddress, setPickupAddress] = useState("Gent Centrum");
  const [destinationAddress, setDestinationAddress] = useState("Brussels Airport");
  const [pickupCoords, setPickupCoords] = useState<Coordinates | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<Coordinates | null>(null);
  const [pickupTime, setPickupTime] = useState(() => {
    const now = new Date();
    return now.toISOString().slice(0, 16);
  });
  const [surgeMultiplier, setSurgeMultiplier] = useState(1.0);

  // Fetch active hubs and zone tiers
  const { data: hubs = [] } = useActiveHubLocations();
  const { data: zoneTiers = [] } = useActiveZonePricingTiers();
  const { data: mapkitToken } = useMapKitToken();

  // Use the route calculation hook
  const { route, isLoading: routeLoading, error: routeError } = useRouteCalculation({
    pickup: pickupCoords,
    dropoff: destinationCoords,
    mapkitToken,
  });

  // Get distance and duration from route or fallback
  const distance = route?.distance_km ?? 15;
  const duration = route?.duration_minutes ?? 25;

  const breakdown = calculateAdvancedPrice({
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
  });

  const handlePickupSelect = (address: string, lat?: number, lng?: number) => {
    setPickupAddress(address);
    if (lat !== undefined && lng !== undefined) {
      setPickupCoords({ lat, lng });
    }
  };

  const handleDestinationSelect = (address: string, lat?: number, lng?: number) => {
    setDestinationAddress(address);
    if (lat !== undefined && lng !== undefined) {
      setDestinationCoords({ lat, lng });
    }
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
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground">Ritparameters</h4>
            
            <div className="space-y-3">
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
            </div>

            {/* Route calculation status */}
            {routeLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-secondary/50 rounded-lg">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Route berekenen...</span>
              </div>
            ) : route ? (
              <div className="p-3 bg-secondary/50 rounded-lg space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Route className="h-4 w-4 text-primary" />
                  <span>Route berekend</span>
                  {route.is_estimate && (
                    <Badge variant="outline" className="text-xs">Schatting</Badge>
                  )}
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
                
                {/* Zone info */}
                {breakdown.zoneInfo?.hub && (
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
            ) : pickupCoords && destinationCoords ? (
              routeError ? (
                <div className="flex items-center gap-2 text-sm text-destructive p-3 bg-destructive/10 rounded-lg">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Fout bij routeberekening</span>
                </div>
              ) : null
            ) : (
              <div className="p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
                <p>Selecteer een ophaallocatie en bestemming uit de suggesties om de route automatisch te berekenen.</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="sim_time" className="text-sm">Ophaaltijd</Label>
              <Input
                id="sim_time"
                type="datetime-local"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
              />
            </div>

            {pricing.surge_enabled && (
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
            <h4 className="font-medium text-sm text-muted-foreground">Prijsberekening</h4>
            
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
                <div className="flex justify-between text-success">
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
                  {breakdown.surchargesApplied.map((surcharge, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{surcharge}</span>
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
                    {breakdown.airportDirection === 'to' ? 'Naar' : 
                     breakdown.airportDirection === 'from' ? 'Vanaf' : 'Intern'}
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

            {/* Profitability Analysis */}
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
                  {breakdown.warnings.map((warning, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-destructive">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{warning}</span>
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
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
