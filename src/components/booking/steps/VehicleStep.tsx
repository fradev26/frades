import { useEffect, useState } from "react";
import { Users, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useBooking } from "../BookingContext";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Vehicle {
  id: string;
  model: string;
  brand: string | null;
  seats: number;
  status: string;
  color: string | null;
}

const VehicleStep = () => {
  const { selectedVehicleId, setSelectedVehicleId, passengers, setCalculatedPrice } = useBooking();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchVehicles = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("vehicles")
          .select("*")
          .eq("status", "available")
          .gte("seats", passengers)
          .order("seats", { ascending: true });

        if (error) throw error;
        setVehicles(data || []);
      } catch (error) {
        console.error("Error fetching vehicles:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchVehicles();
  }, [passengers]);

  const handleSelectVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    // Mock price calculation - will be replaced with edge function
    const mockPrice = Math.floor(Math.random() * 50) + 25;
    setCalculatedPrice(mockPrice);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-4">
          <h2 className="text-xl font-semibold text-foreground">Select Your Vehicle</h2>
          <p className="text-sm text-muted-foreground mt-1">Choose from available vehicles</p>
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 border border-border rounded-lg">
            <Skeleton className="h-24 w-full mb-3" />
            <Skeleton className="h-4 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (vehicles.length === 0) {
    return (
      <div className="text-center py-8">
        <h2 className="text-xl font-semibold text-foreground mb-2">No Vehicles Available</h2>
        <p className="text-muted-foreground">
          Sorry, no vehicles are available for {passengers} passengers at this time.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Select Your Vehicle</h2>
        <p className="text-sm text-muted-foreground mt-1">Choose from available vehicles</p>
      </div>

      <div className="space-y-3">
        {vehicles.map((vehicle) => {
          const isSelected = selectedVehicleId === vehicle.id;
          const displayName = vehicle.brand 
            ? `${vehicle.brand} ${vehicle.model}` 
            : vehicle.model;
          
          return (
            <div
              key={vehicle.id}
              className={cn(
                "p-4 border rounded-lg transition-all duration-200 cursor-pointer",
                isSelected
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:border-muted-foreground/50"
              )}
              onClick={() => handleSelectVehicle(vehicle.id)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  {/* Vehicle Image Placeholder */}
                  <div className="w-full h-20 bg-secondary rounded-lg mb-3 flex items-center justify-center">
                    <span className="text-3xl">🚗</span>
                  </div>
                  
                  <h3 className="font-semibold text-foreground">{displayName}</h3>
                  
                  <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {vehicle.seats} seats
                    </span>
                    {vehicle.color && (
                      <span className="capitalize">{vehicle.color}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Badge variant="secondary" className="bg-success/10 text-success border-success/20">
                    Available
                  </Badge>
                  
                  <div className="text-right">
                    <p className="text-lg font-semibold text-foreground">
                      €{Math.floor(Math.random() * 50) + 25}
                    </p>
                    <p className="text-xs text-muted-foreground">estimated</p>
                  </div>

                  <Button
                    variant={isSelected ? "taxi" : "outline"}
                    size="sm"
                    className="mt-2"
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        Selected
                      </>
                    ) : (
                      "Select"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VehicleStep;
