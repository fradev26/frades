import { MapPin, Clock, User, Navigation, VolumeX, MessageCircle, Music, ExternalLink, Headphones, Timer } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PlatformIcon, { Platform, PLATFORMS } from "@/components/preferences/PlatformIcon";
import { cn } from "@/lib/utils";
import { WaitingTimer } from "@/components/driver/WaitingTimer";
import { RideMeter } from "@/components/rides/RideMeter";
import { usePricingConfig } from "@/hooks/usePricing";

export interface PlaylistLink {
  id?: string;
  platform: Platform;
  url: string;
  name: string;
}

export interface CustomerPreferences {
  driverCommunication: "talkative" | "quiet" | null;
  musicGenres: string[];
  silentRide: boolean;
  playlistLinks?: PlaylistLink[];
}

export interface Ride {
  id: string;
  customer: string;
  pickup: string;
  dropoff: string;
  pickupTime: string;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  price: number;
  silentRide?: boolean;
  customerPreferences?: CustomerPreferences;
  // Waiting time tracking
  actualWaitingMinutes?: number;
  waitingStartedAt?: string | null;
  waitingCost?: number;
  // Ride tracking
  startedAt?: string | null;
  estimatedDistanceKm?: number | null;
  // Business ride info
  rideType?: string;
  // Payment tracking
  paymentStatus?: string | null;
}

interface RideCardProps {
  ride: Ride;
  showActions?: boolean;
  onAccept?: (id: string) => void;
  onStart?: (id: string) => void;
  onComplete?: (id: string) => void;
  allowComplete?: boolean;
  onPay?: (id: string) => void;
  onNavigate?: (address: string) => void;
}

const statusConfig = {
  pending: { label: "Wachtend", className: "bg-amber-200 text-amber-900 border-amber-300" },
  accepted: { label: "Geaccepteerd", className: "bg-emerald-200 text-emerald-900 border-emerald-300" },
  in_progress: { label: "Onderweg", className: "bg-blue-200 text-blue-900 border-blue-300" },
  completed: { label: "Voltooid", className: "bg-green-200 text-green-900 border-green-300" },
  cancelled: { label: "Geannuleerd", className: "bg-red-200 text-red-900 border-red-300" },
};

const RideCard = ({ ride, showActions = true, onAccept, onStart, onComplete, allowComplete = false, onPay, onNavigate }: RideCardProps) => {
  const { data: pricing } = usePricingConfig();
  const status = statusConfig[ride.status];
  const showMeter = ride.status === "in_progress" && ride.startedAt && pricing;

  // Status flow steps
  const statusSteps = [
    { key: "pending", label: "Ingepland" },
    { key: "in_progress", label: "Onderweg" },
    { key: "completed", label: "Voltooid" },
    { key: "paid", label: "Betaald" },
  ];
  const currentStepIndex = ride.status === "pending" || ride.status === "accepted" ? 0 
    : ride.status === "in_progress" ? 1 
    : ride.status === "completed" ? 2 
    : 3;

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        {/* Status Flow Indicator */}
        <div className="flex items-center justify-between px-4 pt-3 pb-1">
          {statusSteps.map((step, i) => (
            <div key={step.key} className="flex items-center flex-1 last:flex-initial">
              <div className="flex flex-col items-center">
                <div className={cn(
                  "w-2.5 h-2.5 rounded-full transition-colors",
                  i <= currentStepIndex ? "bg-primary" : "bg-muted-foreground/30"
                )} />
                <span className={cn(
                  "text-[9px] mt-0.5",
                  i <= currentStepIndex ? "text-primary font-medium" : "text-muted-foreground/50"
                )}>{step.label}</span>
              </div>
              {i < statusSteps.length - 1 && (
                <div className={cn(
                  "flex-1 h-px mx-1 mb-3",
                  i < currentStepIndex ? "bg-primary" : "bg-muted-foreground/20"
                )} />
              )}
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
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

          {/* Customer Preferences */}
          {ride.customerPreferences && (
            <div className="pt-3 border-t border-border">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Voorkeuren</p>
              <div className="flex flex-wrap gap-2">
                {ride.customerPreferences.driverCommunication === "quiet" && (
                  <Badge variant="secondary" className="gap-1">
                    <VolumeX className="w-3 h-3" />
                    Stille rit
                  </Badge>
                )}
                {ride.customerPreferences.driverCommunication === "talkative" && (
                  <Badge variant="secondary" className="gap-1">
                    <MessageCircle className="w-3 h-3" />
                    Praatgraag
                  </Badge>
                )}
                {ride.customerPreferences.musicGenres.length > 0 && (
                  <Badge variant="secondary" className="gap-1">
                    <Music className="w-3 h-3" />
                    {ride.customerPreferences.musicGenres.slice(0, 2).join(", ")}
                    {ride.customerPreferences.musicGenres.length > 2 && ` +${ride.customerPreferences.musicGenres.length - 2}`}
                  </Badge>
                )}
              </div>
              
              {/* Playlist Links for Chauffeur */}
              {ride.customerPreferences.playlistLinks && ride.customerPreferences.playlistLinks.length > 0 && (
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                    <Headphones className="w-3 h-3" />
                    Playlists
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ride.customerPreferences.playlistLinks.map((playlist, index) => (
                      <a
                        key={playlist.id || `playlist-${index}`}
                        href={playlist.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium",
                          "bg-secondary hover:bg-secondary/80 transition-colors group"
                        )}
                      >
                        <span
                          className={cn(
                            "w-5 h-5 rounded flex items-center justify-center text-white",
                            PLATFORMS[playlist.platform].bgClass
                          )}
                        >
                          <PlatformIcon platform={playlist.platform} size="sm" />
                        </span>
                        <span className="text-foreground max-w-[120px] truncate">
                          {playlist.name}
                        </span>
                        <ExternalLink className="w-3 h-3 text-muted-foreground group-hover:text-foreground transition-colors" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          
          {/* Waiting Timer for accepted rides */}
          {showActions && ride.status === "accepted" && (
            <div className="pt-3 border-t border-border">
              <WaitingTimer
                rideId={ride.id}
                initialWaitingMinutes={ride.actualWaitingMinutes || 0}
                waitingStartedAt={ride.waitingStartedAt}
                overrideFreeMinutes={ride.rideType === "airport" ? 30 : undefined}
              />
            </div>
          )}

          {/* Live Meter for in_progress rides */}
          {showMeter && (
            <div className="pt-3 border-t border-border">
              <RideMeter
                startedAt={ride.startedAt!}
                basePrice={pricing.base_price}
                estimatedPrice={ride.price}
                waitingCost={ride.waitingCost || 0}
                pricePerMinute={pricing.price_per_minute}
                pricePerKm={pricing.price_per_km}
                estimatedDistanceKm={ride.estimatedDistanceKm || 0}
                variant="driver"
              />
            </div>
          )}
          
          {/* Show waiting cost if applicable (for non-in_progress rides) */}
          {!showMeter && ride.waitingCost && ride.waitingCost > 0 && (
            <div className="pt-3 border-t border-border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Timer className="w-3 h-3" />
                  Wachttijd ({ride.actualWaitingMinutes} min)
                </span>
                <span className="font-medium text-warning">+€{ride.waitingCost.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 bg-secondary border-t border-border">
          <p className="text-xl font-semibold text-primary">€{ride.price.toFixed(2)}</p>
          
          {showActions && (
            <div className="flex gap-2 items-center">
              {onPay && (ride.status === "pending" || ride.status === "accepted" || ride.status === "in_progress") && (
                ride.paymentStatus === "paid" ? (
                  <Badge className="bg-emerald-200 text-emerald-900 border-emerald-300">Betaald</Badge>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => onPay(ride.id)}>
                    Betalen
                  </Button>
                )
              )}
              {ride.status === "pending" && !allowComplete && (
                <Button variant="taxi" size="sm" onClick={() => onAccept?.(ride.id)}>
                  Accepteren
                </Button>
              )}
              {ride.status === "accepted" && !allowComplete && (
                <Button variant="taxi" size="sm" onClick={() => onStart?.(ride.id)}>
                  Start Rit
                </Button>
              )}
              {(ride.status === "in_progress" || allowComplete) && onComplete && (
                <Button variant="taxi" size="sm" onClick={() => onComplete?.(ride.id)}>
                  {allowComplete ? "Rit afronden" : "Beëindig rit"}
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
