import { useEffect, useCallback } from "react";
import { Plus, X, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBooking } from "../BookingContext";
import AddressAutocomplete from "../AddressAutocomplete";
import { cn } from "@/lib/utils";
import { CalendarIcon, Clock } from "lucide-react";
import { useRouteCalculation } from "@/hooks/useRouteCalculation";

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
  } = useBooking();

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

  return (
    <div className="space-y-5">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Boek Uw Rit</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {mode === "route" ? "Voer uw route details in" : "Boek per uur"}
        </p>
      </div>

      {/* Pickup Address */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Ophaaladres</Label>
        <AddressAutocomplete
          value={pickupAddress}
          onChange={setPickupAddress}
          onSelect={handlePickupSelect}
          placeholder="Waar kunnen we u ophalen?"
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
            <Label className="text-sm font-medium">Naar</Label>
            <AddressAutocomplete
              value={destinationAddress}
              onChange={setDestinationAddress}
              onSelect={handleDestinationSelect}
              placeholder="Waar wilt u naartoe?"
              variant="destination"
            />
          </div>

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

          {/* Route info */}
          {(isCalculatingRoute || route) && (
            <div className="p-3 bg-secondary rounded-lg transition-all duration-200">
              {isCalculatingRoute ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Route berekenen...
                </div>
              ) : route && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {route.distance_km} km • ~{route.duration_minutes} min
                    {route.is_estimate && " (schatting)"}
                  </span>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {mode === "hourly" && (
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Clock className="w-4 h-4 text-primary" />
            Duur
          </Label>
          <Select
            value={hourlyDuration.toString()}
            onValueChange={(value) => setHourlyDuration(parseInt(value))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecteer duur" />
            </SelectTrigger>
            <SelectContent>
              {[2, 3, 4, 5, 6, 8, 10, 12].map((hours) => (
                <SelectItem key={hours} value={hours.toString()}>
                  {hours} uur
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Date & Time */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <CalendarIcon className="w-4 h-4" />
            Datum
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal transition-all duration-200",
                  !date && "text-muted-foreground"
                )}
              >
                {date ? format(date, "dd/MM/yyyy") : "Selecteer datum"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                initialFocus
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Clock className="w-4 h-4" />
            Tijd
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
              className="shrink-0 text-xs"
            >
              Nu
            </Button>
          </div>
        </div>
      </div>

      {/* Passengers */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Passagiers</Label>
        <Select
          value={passengers.toString()}
          onValueChange={(value) => setPassengers(parseInt(value))}
        >
          <SelectTrigger className="transition-all duration-200">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
              <SelectItem key={num} value={num.toString()}>
                {num} {num === 1 ? "passagier" : "passagiers"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default RouteTimeStep;
