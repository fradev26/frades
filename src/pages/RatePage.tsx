import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { Loader2, MapPin, Calendar, CheckCircle, AlertCircle } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import StarRating from "@/components/ratings/StarRating";
import { supabase } from "@/integrations/supabase/client";
import { useSubmitRating, useRideRating } from "@/hooks/useRideRating";
import { useToast } from "@/hooks/use-toast";

interface RideDetails {
  id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  price: number;
  driver_id: string | null;
  customer_id: string;
}

const RatePage = () => {
  const { rideId } = useParams<{ rideId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [ride, setRide] = useState<RideDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const { data: existingRating, isLoading: checkingRating } = useRideRating(rideId);
  const submitRating = useSubmitRating();

  useEffect(() => {
    const fetchRide = async () => {
      if (!rideId) {
        setError("Geen rit ID opgegeven");
        setLoading(false);
        return;
      }

      try {
        const { data, error: fetchError } = await supabase
          .from("rides")
          .select("id, pickup_location, dropoff_location, pickup_time, price, driver_id, customer_id")
          .eq("id", rideId)
          .eq("status", "completed")
          .single();

        if (fetchError) throw fetchError;
        if (!data) {
          setError("Rit niet gevonden of nog niet afgerond");
          return;
        }

        setRide(data);
      } catch (err) {
        console.error("Error fetching ride:", err);
        setError("Kon ritgegevens niet ophalen");
      } finally {
        setLoading(false);
      }
    };

    fetchRide();
  }, [rideId]);

  const handleSubmit = async () => {
    if (!ride || rating === 0) return;

    try {
      await submitRating.mutateAsync({
        rideId: ride.id,
        rating,
        feedback: feedback.trim() || undefined,
        driverId: ride.driver_id,
      });

      setIsSuccess(true);
      toast({
        title: "Bedankt!",
        description: "Uw beoordeling is succesvol verstuurd.",
      });

      // Redirect after success
      setTimeout(() => {
        navigate("/portal/activity");
      }, 3000);
    } catch (err) {
      // Error handled by hook
    }
  };

  if (loading || checkingRating) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 pt-24 pb-24 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 pt-24 pb-12 flex items-center justify-center">
          <Card className="max-w-md mx-4">
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
              <h2 className="text-lg font-semibold mb-2">Oeps!</h2>
              <p className="text-muted-foreground mb-4">{error}</p>
              <Button onClick={() => navigate("/")}>Terug naar home</Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  // Already rated
  if (existingRating) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 pt-24 pb-24 flex items-center justify-center">
          <Card className="max-w-md mx-4">
            <CardContent className="p-8 text-center">
              <CheckCircle className="w-12 h-12 text-success mx-auto mb-4" />
              <h2 className="text-lg font-semibold mb-2">Al beoordeeld</h2>
              <p className="text-muted-foreground mb-4">
                U heeft deze rit al beoordeeld met {existingRating.rating} sterren.
              </p>
              <Button onClick={() => navigate("/portal/activity")}>
                Naar mijn ritten
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  // Success state
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 pt-24 pb-24 flex items-center justify-center">
          <Card className="max-w-md mx-4">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-success" />
              </div>
              <h2 className="text-xl font-semibold mb-2">
                Bedankt voor uw beoordeling!
              </h2>
              <p className="text-muted-foreground mb-6">
                Uw feedback helpt ons onze service te verbeteren.
              </p>
              {rating >= 4 && (
                <div className="border-t border-border pt-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <p className="text-sm text-muted-foreground mb-3">
                    Blij dat u tevreden bent! Wilt u uw ervaring ook delen op Google?
                  </p>
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => window.open("https://g.page/r/CSxfshTVSXXFECA/review", "_blank")}
                  >
                    ⭐ Schrijf een Google Review
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-24">
        <div className="container mx-auto px-4 max-w-md">
          <Card>
            <CardContent className="p-6">
              {/* Ride Summary */}
              {ride && (
                <div className="border-b border-border pb-4 mb-6">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                    <Calendar className="w-4 h-4" />
                    {format(new Date(ride.pickup_time), "d MMMM yyyy 'om' HH:mm", {
                      locale: nl,
                    })}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                      <span className="text-sm">{ride.pickup_location}</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                      <span className="text-sm">{ride.dropoff_location}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Rating Form */}
              <div className="text-center">
                <h1 className="text-xl font-semibold mb-2">Hoe was uw rit?</h1>
                <p className="text-sm text-muted-foreground mb-6">
                  Uw feedback duurt minder dan 30 seconden
                </p>

                <div className="flex justify-center mb-6">
                  <StarRating
                    value={rating}
                    onChange={setRating}
                    size="lg"
                    showLabel
                  />
                </div>

                {rating > 0 && (
                  <div className="text-left space-y-2 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <label className="text-sm text-muted-foreground">
                      Wilt u nog iets delen? (optioneel)
                    </label>
                    <Textarea
                      placeholder="Vertel ons over uw ervaring..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      rows={3}
                      maxLength={500}
                      className="resize-none"
                    />
                    <p className="text-xs text-muted-foreground text-right">
                      {feedback.length}/500
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleSubmit}
                  disabled={rating === 0 || submitRating.isPending}
                  className="w-full"
                  size="lg"
                >
                  {submitRating.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Versturen...
                    </>
                  ) : (
                    "Verstuur Beoordeling"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RatePage;
