import { Plus, X, MapPin, Navigation } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBooking } from "../BookingContext";
import { cn } from "@/lib/utils";
import { CalendarIcon, Clock } from "lucide-react";

const RouteTimeStep = () => {
  const {
    mode,
    pickupAddress,
    setPickupAddress,
    destinationAddress,
    setDestinationAddress,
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
  } = useBooking();

  const setTimeToNow = () => {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");
    setTime(`${hours}:${minutes}`);
    if (!date) {
      setDate(now);
    }
  };

  return (
    <div className="space-y-5">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Book Your Ride</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {mode === "route" ? "Enter your route details" : "Book by the hour"}
        </p>
      </div>

      {/* Pickup Address */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <MapPin className="w-4 h-4 text-success" />
          Pick-up Address
        </Label>
        <Input
          placeholder="Where can we pick you up?"
          value={pickupAddress}
          onChange={(e) => setPickupAddress(e.target.value)}
        />
      </div>

      {mode === "route" && (
        <>
          {/* Intermediate Stops */}
          {stops.map((stop, index) => (
            <div key={stop.id} className="space-y-2 relative">
              <Label className="flex items-center gap-2 text-sm font-medium">
                <div className="w-4 h-4 rounded-full bg-muted flex items-center justify-center text-xs">
                  {index + 1}
                </div>
                Stop {index + 1}
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder={`Stop ${index + 1} address`}
                  value={stop.address}
                  onChange={(e) => updateStop(stop.id, e.target.value)}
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
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Navigation className="w-4 h-4 text-primary" />
              To
            </Label>
            <Input
              placeholder="Where do you want to go?"
              value={destinationAddress}
              onChange={(e) => setDestinationAddress(e.target.value)}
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
              Add stop
            </Button>
          )}
        </>
      )}

      {mode === "hourly" && (
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Clock className="w-4 h-4 text-primary" />
            Duration
          </Label>
          <Select
            value={hourlyDuration.toString()}
            onValueChange={(value) => setHourlyDuration(parseInt(value))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select duration" />
            </SelectTrigger>
            <SelectContent>
              {[2, 3, 4, 5, 6, 8, 10, 12].map((hours) => (
                <SelectItem key={hours} value={hours.toString()}>
                  {hours} hours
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
            Date
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                {date ? format(date, "dd/MM/yyyy") : "Select date"}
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
            Time
          </Label>
          <div className="flex gap-2">
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="flex-1"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={setTimeToNow}
              className="shrink-0 text-xs"
            >
              Now
            </Button>
          </div>
        </div>
      </div>

      {/* Passengers */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Passengers</Label>
        <Select
          value={passengers.toString()}
          onValueChange={(value) => setPassengers(parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
              <SelectItem key={num} value={num.toString()}>
                {num} {num === 1 ? "passenger" : "passengers"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default RouteTimeStep;
