import { MapPin, Clock, User, Navigation, Volume2, VolumeX } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface Ride {
  id: string;
  customer: string;
  pickup: string;
  dropoff: string;
  pickupTime: string;
  status: "pending" | "accepted" | "in_progress" | "completed";
  price: number;
  silentRide?: boolean;
}

interface RideCardProps {
  ride: Ride;
  showActions?: boolean;
  onAccept?: (id: string) => void;
  onStart?: (id: string) => void;
  onComplete?: (id: string) => void;
  onNavigate?: (address: string) => void;
}

const statusConfig = {
  pending: { label: "Wachtend", className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  accepted: { label: "Geaccepteerd", className: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  in_progress: { label: "Onderweg", className: "bg-primary/20 text-primary border-primary/30" },
  completed: { label: "Voltooid", className: "bg-success/20 text-success border-success/30" },
};

const RideCard = ({ ride, showActions = true, onAccept, onStart, onComplete, onNavigate }: RideCardProps) => {
  const status = statusConfig[ride.status];

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
              <User className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium text-foreground">{ride.customer}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {ride.pickupTime}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {ride.silentRide && (
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center" title="Stille rit">
                <VolumeX className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
            <Badge className={status.className}>{status.label}</Badge>
          </div>
        </div>

        {/* Locations */}
        <div className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-success mt-1.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Ophalen</p>
              <p className="text-foreground">{ride.pickup}</p>
            </div>
            {showActions && (
              <Button variant="glass" size="icon" onClick={() => onNavigate?.(ride.pickup)}>
                <Navigation className="w-4 h-4" />
              </Button>
            )}
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-primary mt-1.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Afzetten</p>
              <p className="text-foreground">{ride.dropoff}</p>
            </div>
            {showActions && (
              <Button variant="glass" size="icon" onClick={() => onNavigate?.(ride.dropoff)}>
                <Navigation className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 bg-secondary/30 border-t border-border/50">
          <p className="text-xl font-bold text-primary">€{ride.price.toFixed(2)}</p>
          
          {showActions && (
            <div className="flex gap-2">
              {ride.status === "pending" && (
                <Button variant="taxi" size="sm" onClick={() => onAccept?.(ride.id)}>
                  Accepteren
                </Button>
              )}
              {ride.status === "accepted" && (
                <Button variant="taxi" size="sm" onClick={() => onStart?.(ride.id)}>
                  Start Rit
                </Button>
              )}
              {ride.status === "in_progress" && (
                <Button variant="taxi" size="sm" onClick={() => onComplete?.(ride.id)}>
                  Voltooien
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RideCard;
