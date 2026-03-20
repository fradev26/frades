import { useEffect, useCallback, useState, useMemo } from "react";
import { Plus, X, Loader2, Minus, MapPin, Euro, Info, Plane, CheckCircle, AlertCircle } from "lucide-react";
import { format, Locale } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import { useTranslation } from "react-i18next";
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
import { useMapKitToken } from "@/hooks/useMapKitToken";
import { useServerPriceCalculation, formatPrice } from "@/hooks/useServerPriceCalculation";
import { supabase } from "@/integrations/supabase/client";

const dateLocales: Record<string, Locale> = { nl, en: enUS, fr, de };

const RouteTimeStep = () => {
  const { t, i18n } = useTranslation('booking');
  const currentLocale = dateLocales[i18n.language] || nl;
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
    getPickupDateTime,
    getArrivalDateTime,
    routeDuration,
  } = useBooking();

  const [dateOpen, setDateOpen] = useState(false);
  const [isTrackingFlight, setIsTrackingFlight] = useState(false);
  const [flightError, setFlightError] = useState<string | null>(null);
  
  // Check if this is an airport transfer
  const showFlightField = isAirportTransfer();
  
  // Fetch mapkit token for route calculation
  const { data: mapkitToken } = useMapKitToken();
  // Get stop coordinates for route calculation
  const stopCoords = stops
    .filter(s => s.lat && s.lng)
    .map(s => ({ lat: s.lat!, lng: s.lng! }));

  // Calculate route when coordinates are available
  const { route, isLoading: isCalculatingRoute } = useRouteCalculation({
    pickup: pickupCoords,
    dropoff: destinationCoords,
    stops: stopCoords,
    mapkitToken,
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
        setFlightError(data.message || t('flightNotFound'));
        setFlightInfo(null);
      } else {
        setFlightInfo(data);
        setFlightError(null);
      }
    } catch (err) {
      console.error("Flight tracking error:", err);
      setFlightError(t('flightLookupError'));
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

  // Server-side price calculation for display
  const priceParams = useMemo(() => {
    const pickupDateTime = getPickupDateTime();
    if (!pickupDateTime) return null;
    
    if (mode === "route" && route) {
      return {
        mode: "route" as const,
        distanceKm: route.distance_km,
        durationMin: route.duration_minutes,
        pickupTime: pickupDateTime,
        pickupAddress,
        destinationAddress,
        pickupLat: pickupCoords?.lat,
        pickupLng: pickupCoords?.lng,
      };
    }
    
    if (mode === "hourly" && hourlyDuration) {
      return {
        mode: "hourly" as const,
        pickupTime: pickupDateTime,
        pickupAddress,
        pickupLat: pickupCoords?.lat,
        pickupLng: pickupCoords?.lng,
        hourlyDuration,
        isOwnVehicle: true, // Show lowest "from" price in step 1
      };
    }
    
    return null;
  }, [mode, route, hourlyDuration, pickupAddress, pickupCoords, destinationAddress, getPickupDateTime]);

  const { data: estimatedPrice } = useServerPriceCalculation(priceParams);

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
        <h2 className="text-xl font-semibold text-foreground">{t('bookYourRide')}</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {mode === "route" ? t('enterRouteDetails') : t('bookByHour')}
        </p>
      </div>

      {/* Pickup Address */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">{t('pickupAddress')}</Label>
        <AddressAutocomplete
          value={pickupAddress}
          onChange={setPickupAddress}
          onSelect={handlePickupSelect}
          placeholder={t('pickupExample')}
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
                {t('stopNumber', { number: index + 1 })}
              </Label>
              <div className="flex gap-2">
                <AddressAutocomplete
                  value={stop.address}
                  onChange={(value) => updateStop(stop.id, value)}
                  onSelect={handleStopSelect(stop.id)}
                  placeholder={t('stopAddress', { number: index + 1 })}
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
            <Label className="text-sm font-medium">{t('destination')}</Label>
            <AddressAutocomplete
              value={destinationAddress}
              onChange={setDestinationAddress}
              onSelect={handleDestinationSelect}
              placeholder={t('destinationExample')}
              variant="destination"
            />
          </div>

          {/* Flight Number Field (shown for airport transfers) */}
          {showFlightField && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm font-medium">
                <Plane className="w-4 h-4 text-primary" />
                {t('flightNumber')}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p>{t('flightTrackingTooltip')}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </Label>
              <div className="relative">
                <Input
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
                  placeholder={t('flightNumberExample')}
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
                    {t('flightArrival')}: {flightInfo.arrival.airport} ({flightInfo.arrival.iata})
                    {flightInfo.is_delayed && flightInfo.delay_minutes > 0 && (
                      <span className="ml-2 text-amber-600 dark:text-amber-400 font-medium">
                        ⚠️ {t('flightDelay', { minutes: flightInfo.delay_minutes })}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ✓ {t('flightMonitored')}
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
              {t('addStop')}
            </Button>
          )}

          {/* Route info with price indication */}
          {(isCalculatingRoute || route) && (
            <div className="p-4 bg-secondary/50 border border-border rounded-lg transition-all duration-200">
              {isCalculatingRoute ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t('routeCalculating')}
                </div>
              ) : route && (
                <div className="space-y-3">
                  {/* Route summary */}
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-foreground font-medium">{t('routeCalculated')}</span>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{route.distance_km} {t('km')}</span>
                    <span>•</span>
                    <span>~{route.duration_minutes} {t('min')}</span>
                    {route.is_estimate && (
                      <>
                        <span>•</span>
                        <span className="text-xs">({t('estimate')})</span>
                      </>
                    )}
                  </div>
                  
                   {/* Price indication */}
                   {estimatedPrice && (
                     <div className="pt-2 border-t border-border">
                       <div className="flex items-center gap-2">
                         <Euro className="w-4 h-4 text-success shrink-0" />
                         <span className="text-foreground font-semibold">
                           {t('estimatedPriceFrom', { price: formatPrice(estimatedPrice.totalPrice) })}
                         </span>
                         <span className="text-xs text-muted-foreground">incl. BTW</span>
                       </div>
                       {/* Estimated arrival time */}
                       {(() => {
                         const arrival = getArrivalDateTime();
                         if (arrival && date && time) {
                           return (
                             <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                               <Clock className="w-3.5 h-3.5 shrink-0" />
                               <span>{t('estimatedArrival')}: <span className="font-medium text-foreground">{format(arrival, "HH:mm")}</span></span>
                             </div>
                           );
                         }
                         return null;
                       })()}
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
              {t('hourlyDuration')}
            </Label>
            <Select
              value={hourlyDuration.toString()}
              onValueChange={(value) => setHourlyDuration(parseInt(value))}
            >
              <SelectTrigger className="bg-background">
                <SelectValue placeholder={t('selectDuration')} />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((hours) => (
                  <SelectItem key={hours} value={hours.toString()}>
                    {hours} {t('hours')}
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
                   {t('estimatedPriceFrom', { price: formatPrice(estimatedPrice.totalPrice) })}
                 </span>
                 <span className="text-xs text-muted-foreground">incl. BTW</span>
               </div>
               <p className="text-xs text-muted-foreground mt-1">
                 {t('hoursService', { hours: hourlyDuration })}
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
            {t('date')}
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
                {date ? format(date, "d MMM yyyy", { locale: currentLocale }) : t('chooseDate')}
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
                locale={currentLocale}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Clock className="w-4 h-4" />
            {t('pickupTime')}
          </Label>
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
              {t('timeNow')}
            </Button>
          </div>
          {(() => {
            if (date && time) {
              const [h, m] = time.split(':').map(Number);
              const pickup = new Date(date);
              pickup.setHours(h, m, 0, 0);
              const minTime = new Date();
              minTime.setMinutes(minTime.getMinutes() + 90);
              if (pickup < minTime) {
                return (
                  <p className="text-sm text-destructive flex items-center gap-1.5 mt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {t('minLeadTimeWarning')}
                  </p>
                );
              }
            }
            return null;
          })()}
        </div>
      </div>

      {/* Passengers - Stepper */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <Users className="w-4 h-4" />
          {t('passengers')}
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
              {passengers === 1 ? t('passenger') : t('passengersPlural')}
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
