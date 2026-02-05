import { useEffect, useCallback, useState, useMemo } from "react";
import { Plus, X, Loader2, Minus, MapPin, Euro, Info, Plane, CheckCircle, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useBooking } from "../BookingContext";
import AddressAutocomplete from "../AddressAutocomplete";
import { cn } from "@/lib/utils";
import { CalendarIcon, Clock, Users } from "lucide-react";
import { useRouteCalculation } from "@/hooks/useRouteCalculation";
import { usePricingConfig } from "@/hooks/usePricing";
import { calculatePrice, calculateHourlyPrice, formatPrice } from "@/lib/pricing";
import { supabase } from "@/integrations/supabase/client";

const RouteTimeStep = () => {
  const {
    mode,
    pickupAddress,
    setPickupAddress,
    pickupCoords,
    setPickupCoords,
    destinationAddress,
    setDestinationAddress,
    destinationCoords,
    setDestinationCoords,
    stops,
    addStop,
    updateStop,
    removeStop,
    date,
    setDate,
    time,
    setTime,
    hourlyDuration,
    setHourlyDuration,
    passengers,
    setPassengers,
    setRouteCalculation,
    flightNumber,
    setFlightNumber,
    flightInfo,
    setFlightInfo,
    isAirportTransfer,
  } = useBooking();

  const [dateOpen, setDateOpen] = useState(false);
  const [isTrackingFlight, setIsTrackingFlight] = useState(false);
  const [flightError, setFlightError] = useState<string | null>(null);
  
  // Check if this is an airport transfer
  const showFlightField = isAirportTransfer();
  
  // Fetch pricing config for price estimation
  const { data: pricingConfig } = usePricingConfig();
  // Get stop coordinates for route calculation
  const stopCoords = stops
    .filter(s => s.lat && s.lng)
    .map(s => ({ lat: s.lat!, lng: s.lng! }));

  // Calculate route when coordinates are available
  const { route, isLoading: isCalculatingRoute } = useRouteCalculation({
    pickup: pickupCoords,
    dropoff: destinationCoords,
    stops: stopCoords,
  });

  // Update context when route is calculated
  useEffect(() => {
    if (route) {
      setRouteCalculation(route.distance_km, route.duration_minutes, route.is_estimate);
    }
  }, [route, setRouteCalculation]);

  // Track flight when flight number is entered
  const trackFlight = useCallback(async (flightNum: string) => {
    if (!flightNum || flightNum.length < 4) {
      setFlightInfo(null);
      setFlightError(null);
      return;
    }
    
    setIsTrackingFlight(true);
    setFlightError(null);
    
    try {
      const { data, error } = await supabase.functions.invoke('track-flight', {
        body: { flight_number: flightNum }
      });
      
      if (error) throw error;
      
      if (data.error) {
        setFlightError(data.message || "Vlucht niet gevonden");
        setFlightInfo(null);
      } else {
        setFlightInfo(data);
        setFlightError(null);
      }
    } catch (err) {
      console.error("Flight tracking error:", err);
      setFlightError("Kon vlucht niet opzoeken");
      setFlightInfo(null);
    } finally {
      setIsTrackingFlight(false);
    }
  }, [setFlightInfo]);

  // Debounce flight tracking
  useEffect(() => {
    const timer = setTimeout(() => {
      if (flightNumber && flightNumber.length >= 4) {
        trackFlight(flightNumber);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [flightNumber, trackFlight]);

  // Calculate estimated price for display
  const estimatedPrice = useMemo(() => {
    if (!pricingConfig) return null;
    
    // Create a pickup time for price calculation (use current date/time if not set)
    const pickupDateTime = date && time 
      ? new Date(`${format(date, 'yyyy-MM-dd')}T${time}`)
      : new Date();
    
    if (mode === "route" && route) {
      return calculatePrice({
        distanceKm: route.distance_km,
        durationMin: route.duration_minutes,
        pricing: pricingConfig,
        pickupTime: pickupDateTime,
        pickupAddress,
        destinationAddress,
      });
    }
    
    if (mode === "hourly" && hourlyDuration) {
      return calculateHourlyPrice({
        hours: hourlyDuration,
        pricing: pricingConfig,
        pickupTime: pickupDateTime,
        pickupAddress,
      });
    }
    
    return null;
  }, [mode, route, hourlyDuration, pricingConfig, date, time, pickupAddress, destinationAddress]);

  const handlePickupSelect = useCallback((address: string, lat?: number, lng?: number) => {
    setPickupAddress(address);
    if (lat && lng) {
      setPickupCoords({ lat, lng });
    }
  }, [setPickupAddress, setPickupCoords]);

  const handleDestinationSelect = useCallback((address: string, lat?: number, lng?: number) => {
    setDestinationAddress(address);
    if (lat && lng) {
      setDestinationCoords({ lat, lng });
    }
  }, [setDestinationAddress, setDestinationCoords]);

  const handleStopSelect = useCallback((stopId: string) => (address: string, lat?: number, lng?: number) => {
    updateStop(stopId, address, lat, lng);
  }, [updateStop]);

  const setTimeToNow = useCallback(() => {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");
    setTime(`${hours}:${minutes}`);
    if (!date) {
      setDate(now);
    }
  }, [date, setTime, setDate]);

  const handleDateSelect = (selectedDate: Date | undefined) => {
    setDate(selectedDate);
    setDateOpen(false);
  };

  const incrementPassengers = () => {
    if (passengers < 8) setPassengers(passengers + 1);
  };

  const decrementPassengers = () => {
    if (passengers > 1) setPassengers(passengers - 1);
  };

  return (
    <div className="space-y-5">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Boek uw rit</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {mode === "route" ? "Voer uw routegegevens in" : "Boek per uur"}
        </p>
      </div>

      {/* Pickup Address */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Ophaaladres</Label>
        <AddressAutocomplete
          value={pickupAddress}
          onChange={setPickupAddress}
          onSelect={handlePickupSelect}
          placeholder="bv. Gent Sint-Pietersstation"
          variant="pickup"
        />
      </div>

      {mode === "route" && (
        <>
          {/* Intermediate Stops */}
          {stops.map((stop, index) => (
            <div key={stop.id} className="space-y-2">
              <Label className="flex items-center gap-2 text-sm font-medium">
                <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
                  {index + 1}
                </div>
                Tussenstop {index + 1}
              </Label>
              <div className="flex gap-2">
                <AddressAutocomplete
                  value={stop.address}
                  onChange={(value) => updateStop(stop.id, value)}
                  onSelect={handleStopSelect(stop.id)}
                  placeholder={`Tussenstop ${index + 1} adres`}
                  variant="stop"
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeStop(stop.id)}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}

          {/* Destination */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Bestemming</Label>
            <AddressAutocomplete
              value={destinationAddress}
              onChange={setDestinationAddress}
              onSelect={handleDestinationSelect}
              placeholder="bv. Brussels Airport, Terminal A"
              variant="destination"
            />
          </div>

          {/* Flight Number Field (shown for airport transfers) */}
          {showFlightField && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm font-medium">
                <Plane className="w-4 h-4 text-primary" />
                Vluchtnummer
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p>Voer uw vluchtnummer in zodat we uw vlucht kunnen volgen en de ophaaltijd automatisch aanpassen bij vertraging.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </Label>
              <div className="relative">
                <Input
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
                  placeholder="bv. SN3245"
                  className={cn(
                    "uppercase",
                    flightInfo && !flightError && "border-green-500 focus-visible:ring-green-500",
                    flightError && "border-destructive focus-visible:ring-destructive"
                  )}
                />
                {isTrackingFlight && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                )}
                {flightInfo && !flightError && !isTrackingFlight && (
                  <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
                )}
                {flightError && !isTrackingFlight && (
                  <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-destructive" />
                )}
              </div>
              
              {/* Flight info display */}
              {flightInfo && !flightError && (
                <div className="p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                    <Plane className="w-4 h-4" />
                    <span className="font-medium">{flightInfo.airline} {flightInfo.flight_number}</span>
                  </div>
                  <div className="mt-1 text-xs text-green-600 dark:text-green-500">
                    Aankomst: {flightInfo.arrival.airport} ({flightInfo.arrival.iata})
                    {flightInfo.is_delayed && flightInfo.delay_minutes > 0 && (
                      <span className="ml-2 text-amber-600 dark:text-amber-400 font-medium">
                        ⚠️ {flightInfo.delay_minutes} min vertraging
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ✓ Wij volgen uw vlucht en passen de ophaaltijd aan indien nodig
                  </p>
                </div>
              )}
              
              {flightError && (
                <p className="text-xs text-destructive">{flightError}</p>
              )}
            </div>
          )}

          {/* Add Stop Button */}
          {stops.length < 5 && (
            <Button
              variant="ghost"
              onClick={addStop}
              className="w-full text-muted-foreground hover:text-foreground"
            >
              <Plus className="w-4 h-4 mr-2" />
              Tussenstop toevoegen
            </Button>
          )}

          {/* Route info with price indication */}
          {(isCalculatingRoute || route) && (
            <div className="p-4 bg-secondary/50 border border-border rounded-lg transition-all duration-200">
              {isCalculatingRoute ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Route berekenen...
                </div>
              ) : route && (
                <div className="space-y-3">
                  {/* Route summary */}
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-foreground font-medium">Route berekend</span>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{route.distance_km} km</span>
                    <span>•</span>
                    <span>~{route.duration_minutes} min</span>
                    {route.is_estimate && (
                      <>
                        <span>•</span>
                        <span className="text-xs">(schatting)</span>
                      </>
                    )}
                  </div>
                  
                  {/* Price indication */}
                  {estimatedPrice && (
                    <div className="pt-2 border-t border-border">
                      <div className="flex items-center gap-2">
                        <Euro className="w-4 h-4 text-success shrink-0" />
                        <span className="text-foreground font-semibold">
                          Geschatte prijs: vanaf {formatPrice(estimatedPrice.totalPrice)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Definitieve prijs bij voertuigkeuze
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {mode === "hourly" && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Clock className="w-4 h-4 text-primary" />
              Duur
            </Label>
            <Select
              value={hourlyDuration.toString()}
              onValueChange={(value) => setHourlyDuration(parseInt(value))}
            >
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Selecteer duur" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {[2, 3, 4, 5, 6, 8, 10, 12].map((hours) => (
                  <SelectItem key={hours} value={hours.toString()}>
                    {hours} uur
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Hourly price indication */}
          {estimatedPrice && (
            <div className="p-4 bg-secondary/50 border border-border rounded-lg">
              <div className="flex items-center gap-2">
                <Euro className="w-4 h-4 text-success shrink-0" />
                <span className="text-foreground font-semibold">
                  Geschatte prijs: vanaf {formatPrice(estimatedPrice.totalPrice)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Voor {hourlyDuration} uur chauffeursdienst
              </p>
            </div>
          )}
        </div>
      )}

      {/* Date & Time */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <CalendarIcon className="w-4 h-4" />
            Datum
          </Label>
          <Popover open={dateOpen} onOpenChange={setDateOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal transition-all duration-200",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="w-4 h-4 mr-2 shrink-0" />
                {date ? format(date, "d MMM yyyy", { locale: nl }) : "Kies datum"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 bg-popover" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={handleDateSelect}
                disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                initialFocus
                className="pointer-events-auto"
                locale={nl}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Label className="flex items-center gap-2 text-sm font-medium cursor-help">
                  <Clock className="w-4 h-4" />
                  Aankomsttijd
                  <Info className="w-3 h-3 text-muted-foreground" />
                </Label>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p>Dit is wanneer u op uw bestemming wilt zijn. We berekenen automatisch de ophaaltijd.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <div className="flex gap-2">
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="flex-1 transition-all duration-200"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={setTimeToNow}
              className="shrink-0 text-xs px-3"
            >
              Nu
            </Button>
          </div>
        </div>
      </div>

      {/* Passengers - Stepper */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <Users className="w-4 h-4" />
          Passagiers
        </Label>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={decrementPassengers}
            disabled={passengers <= 1}
            className="h-10 w-10 shrink-0"
          >
            <Minus className="w-4 h-4" />
          </Button>
          <div className="flex-1 text-center">
            <span className="text-lg font-semibold text-foreground">{passengers}</span>
            <span className="text-sm text-muted-foreground ml-2">
              {passengers === 1 ? "passagier" : "passagiers"}
            </span>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={incrementPassengers}
            disabled={passengers >= 8}
            className="h-10 w-10 shrink-0"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RouteTimeStep;
