import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState } from "react";
import { Calendar, Clock, ArrowRight, Users, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import LocationInput from "./LocationInput";

const BookingForm = () => {
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  useUpdateBlocker("booking-form", !!(pickup || dropoff || date || time));
  const [passengers, setPassengers] = useState("1");
  const [showPrice, setShowPrice] = useState(false);

  const handleGetPrice = () => {
    if (pickup && dropoff) {
      setShowPrice(true);
    }
  };

  // Mock price calculation
  const estimatedPrice = showPrice ? Math.floor(Math.random() * 30 + 15) : 0;
  const estimatedTime = showPrice ? Math.floor(Math.random() * 20 + 10) : 0;

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardContent className="p-6 space-y-5">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-foreground">Boek uw rit</h2>
          <p className="text-muted-foreground text-sm mt-1">Veilig, snel en betrouwbaar</p>
        </div>

        {/* Locations */}
        <div className="space-y-4 relative">
          <LocationInput
            label="Ophaallocatie"
            placeholder="Waar kunnen we u ophalen?"
            value={pickup}
            onChange={setPickup}
            variant="pickup"
          />
          
          <div className="absolute left-[1.125rem] top-[3.5rem] w-0.5 h-8 bg-gradient-to-b from-success to-primary" />
          
          <LocationInput
            label="Bestemming"
            placeholder="Waar wilt u naartoe?"
            value={dropoff}
            onChange={setDropoff}
            variant="dropoff"
          />
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              <Calendar className="inline w-4 h-4 mr-1" />
              Datum
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              <Clock className="inline w-4 h-4 mr-1" />
              Tijd
            </label>
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>
        </div>

        {/* Passengers */}
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-2">
            <Users className="inline w-4 h-4 mr-1" />
            Aantal passagiers
          </label>
          <Input
            type="number"
            min="1"
            max="8"
            value={passengers}
            onChange={(e) => setPassengers(e.target.value)}
          />
        </div>

        {/* Price Estimation */}
        {showPrice && (
          <div className="bg-secondary rounded-lg p-4 animate-fade-in border border-border">
            <div className="flex justify-between items-center mb-2">
              <span className="text-muted-foreground">Geschatte prijs</span>
              <span className="text-2xl font-semibold text-primary">€{estimatedPrice}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Geschatte reistijd</span>
              <span className="text-foreground">{estimatedTime} min</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          {!showPrice ? (
            <Button
              variant="taxi"
              size="lg"
              className="w-full"
              onClick={handleGetPrice}
              disabled={!pickup || !dropoff}
            >
              Bereken Prijs
              <ArrowRight className="w-5 h-5" />
            </Button>
          ) : (
            <Button variant="taxi" size="lg" className="w-full">
              <CreditCard className="w-5 h-5" />
              Bevestig & Betaal
            </Button>
          )}
          
          {showPrice && (
            <Button
              variant="taxi-outline"
              size="lg"
              className="w-full"
              onClick={() => setShowPrice(false)}
            >
              Wijzig Rit
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default BookingForm;
