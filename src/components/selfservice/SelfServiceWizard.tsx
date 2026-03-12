import { useState, useCallback, useRef } from "react";
import { Elements } from "@stripe/react-stripe-js";
import { useBooking } from "@/components/booking/BookingContext";
import RouteTimeStep from "@/components/booking/steps/RouteTimeStep";
import VehicleStep from "@/components/booking/steps/VehicleStep";
import KioskPaymentStep from "./KioskPaymentStep";
import { StripePaymentContent, type StripeConfirmHandle } from "@/components/booking/StripePaymentContent";
import { stripePromise } from "@/lib/stripe";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2, RotateCcw, ChevronLeft, ChevronRight, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

const formatLocalISOString = (date: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  const tzOffset = -date.getTimezoneOffset();
  const tzSign = tzOffset >= 0 ? "+" : "-";
  const tzHours = pad(Math.floor(Math.abs(tzOffset) / 60));
  const tzMinutes = pad(Math.abs(tzOffset) % 60);
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${tzSign}${tzHours}:${tzMinutes}`;
};

const STEPS = [
  { label: "Route", number: 1 },
  { label: "Voertuig", number: 2 },
  { label: "Betaling", number: 3 },
] as const;

interface SelfServiceWizardProps {
  onRestart: () => void;
}

const SelfServiceWizard = ({ onRestart }: SelfServiceWizardProps) => {
  const booking = useBooking();
  const stripeRef = useRef<StripeConfirmHandle>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const getCheckoutData = useCallback(() => {
    const pickupDateTime = booking.getPickupDateTime();
    if (!pickupDateTime) {
      toast.error("Selecteer een datum en tijd");
      return null;
    }
    if (!booking.customerEmail) {
      toast.error("E-mailadres is verplicht");
      return null;
    }
    if (!booking.calculatedPrice || booking.calculatedPrice <= 0) {
      toast.error("Prijs kon niet berekend worden");
      return null;
    }

    return {
      pickupAddress: booking.pickupAddress,
      destinationAddress: booking.destinationAddress || booking.pickupAddress,
      pickupTime: formatLocalISOString(pickupDateTime),
      pickupLat: booking.pickupCoords?.lat || null,
      pickupLng: booking.pickupCoords?.lng || null,
      dropoffLat: booking.destinationCoords?.lat || null,
      dropoffLng: booking.destinationCoords?.lng || null,
      bookingMode: "route",
      hourlyDuration: null,
      vehicleId: booking.selectedVehicleId || null,
      price: booking.calculatedPrice,
      estimatedDistanceKm: booking.routeDistance,
      estimatedDurationMinutes: booking.routeDuration,
      stops: null,
      customerEmail: booking.customerEmail,
      customerPhone: booking.customerPhone,
      walletAmountToUse: 0,
      flightNumber: null,
    };
  }, [booking]);

  const handleComplete = async () => {
    setIsLoading(true);
    try {
      const checkoutData = getCheckoutData();
      if (!checkoutData) {
        setIsLoading(false);
        return;
      }

      // If we already have a clientSecret, confirm the payment
      if (clientSecret && stripeRef.current) {
        await stripeRef.current.confirmPayment();
        setIsLoading(false);
        return;
      }

      // Create PaymentIntent
      const { data, error } = await supabase.functions.invoke("create-ride-payment-intent", {
        body: { ...checkoutData, paymentMethodId: null },
      });
      if (error) throw error;

      if (data?.client_secret) {
        setClientSecret(data.client_secret);
        toast.info("Vul je betaalgegevens in en klik nogmaals op bevestigen");
        setIsLoading(false);
        return;
      }
    } catch (error) {
      console.error("Error creating checkout:", error);
      toast.error("Er is een fout opgetreden bij het starten van de betaling");
    }
    setIsLoading(false);
  };

  const canGoNext = () => {
    if (booking.currentStep === 1) return booking.canProceedToStep2();
    if (booking.currentStep === 2) return booking.canProceedToStep3();
    return false;
  };

  const renderStep = () => {
    if (booking.currentStep === 1) return <RouteTimeStep />;
    if (booking.currentStep === 2) return <VehicleStep />;

    // Step 3: Payment
    if (clientSecret) {
      return (
        <Elements
          stripe={stripePromise}
          options={{ clientSecret, locale: "nl", appearance: { theme: "stripe" } }}
        >
          <StripePaymentContent ref={stripeRef} clientSecret={clientSecret} />
        </Elements>
      );
    }
    return <KioskPaymentStep />;
  };

  return (
    <div className="space-y-6">
      {/* Step Indicator */}
      <div className="flex items-center justify-between px-2">
        {STEPS.map((step, i) => (
          <div key={step.number} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold transition-colors",
                  booking.currentStep >= step.number
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {step.number}
              </div>
              <span className="text-sm font-medium mt-1 text-muted-foreground">{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-0.5 flex-1 mx-2 transition-colors",
                  booking.currentStep > step.number ? "bg-primary" : "bg-muted"
                )}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="min-h-[360px]">{renderStep()}</div>

      {/* Navigation */}
      <div className="flex items-center gap-3 pt-2">
        <Button
          variant="outline"
          size="lg"
          className="h-14 text-base"
          onClick={onRestart}
        >
          <RotateCcw className="w-5 h-5 mr-2" />
          Annuleer
        </Button>

        <div className="flex-1 flex gap-3">
          {booking.currentStep > 1 && (
            <Button
              variant="outline"
              size="lg"
              className="h-14 text-base flex-1"
              onClick={booking.previousStep}
            >
              <ChevronLeft className="w-5 h-5 mr-1" />
              Terug
            </Button>
          )}

          {booking.currentStep < 3 ? (
            <Button
              size="lg"
              className="h-14 text-base flex-1"
              onClick={booking.nextStep}
              disabled={!canGoNext()}
            >
              Volgende
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          ) : (
            <Button
              size="lg"
              className="h-14 text-base flex-1"
              onClick={handleComplete}
              disabled={isLoading || !booking.customerEmail}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <CreditCard className="w-5 h-5 mr-2" />
              )}
              {clientSecret ? "Betaal nu" : "Bevestig & Betaal"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SelfServiceWizard;
