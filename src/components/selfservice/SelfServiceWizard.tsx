import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState, useCallback } from "react";
import { useBooking } from "@/components/booking/BookingContext";
import RouteTimeStep from "@/components/booking/steps/RouteTimeStep";
import VehicleStep from "@/components/booking/steps/VehicleStep";
import KioskPaymentStep from "./KioskPaymentStep";
import TerminalPaymentScreen from "./TerminalPaymentScreen";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2, RotateCcw, ChevronLeft, ChevronRight, CreditCard, MapPin, Car } from "lucide-react";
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
  { label: "Route", icon: MapPin },
  { label: "Voertuig", icon: Car },
  { label: "Betaling", icon: CreditCard },
] as const;

interface SelfServiceWizardProps {
  onRestart: () => void;
  onSuccess?: () => void;
}

const SelfServiceWizard = ({ onRestart, onSuccess }: SelfServiceWizardProps) => {
  const booking = useBooking();
  const [isLoading, setIsLoading] = useState(false);
  const [terminalPayment, setTerminalPayment] = useState<{
    paymentIntentId: string;
    amount: number;
  } | null>(null);
  useUpdateBlocker("selfservice-wizard", booking.currentStep > 1 || !!booking.pickupAddress || !!booking.destinationAddress || isLoading || !!terminalPayment);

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

      // Create PaymentIntent via existing edge function
      const { data, error } = await supabase.functions.invoke("create-ride-payment-intent", {
        body: { ...checkoutData, paymentMethodId: null },
      });
      if (error) throw error;

      if (data?.payment_intent_id) {
        // Send to terminal — show terminal payment screen
        setTerminalPayment({
          paymentIntentId: data.payment_intent_id,
          amount: data.amount || checkoutData.price,
        });
      } else {
        throw new Error("Geen payment intent ontvangen");
      }
    } catch (error) {
      console.error("Error creating checkout:", error);
      toast.error("Er is een fout opgetreden bij het starten van de betaling");
    }
    setIsLoading(false);
  };

  const handleTerminalSuccess = () => {
    setTerminalPayment(null);
    if (onSuccess) {
      onSuccess();
    }
  };

  const handleTerminalCancel = () => {
    setTerminalPayment(null);
    toast.info("Betaling geannuleerd");
  };

  // Show terminal payment screen fullscreen when active
  if (terminalPayment) {
    return (
      <TerminalPaymentScreen
        paymentIntentId={terminalPayment.paymentIntentId}
        amount={terminalPayment.amount}
        onSuccess={handleTerminalSuccess}
        onCancel={handleTerminalCancel}
      />
    );
  }

  const canGoNext = () => {
    if (booking.currentStep === 1) return booking.canProceedToStep2();
    if (booking.currentStep === 2) return booking.canProceedToStep3();
    return false;
  };

  const renderStep = () => {
    if (booking.currentStep === 1) return <RouteTimeStep />;
    if (booking.currentStep === 2) return <VehicleStep />;
    return <KioskPaymentStep />;
  };

  return (
    <div className="space-y-8">
      {/* Step Indicator */}
      <div className="flex items-center px-4">
        {STEPS.map((step, i) => {
          const stepNum = i + 1;
          const isActive = booking.currentStep === stepNum;
          const isCompleted = booking.currentStep > stepNum;
          const Icon = step.icon;

          return (
            <>
              <div key={stepNum} className="flex flex-col items-center" style={{ width: 72 }}>
                <div
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300",
                    isActive && "bg-primary text-primary-foreground shadow-lg scale-110",
                    isCompleted && "bg-success text-success-foreground",
                    !isActive && !isCompleted && "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={cn(
                    "text-sm font-medium mt-2 transition-colors",
                    isActive && "text-foreground",
                    isCompleted && "text-success",
                    !isActive && !isCompleted && "text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={cn(
                    "h-0.5 flex-1 rounded-full transition-colors -mt-4",
                    booking.currentStep > stepNum ? "bg-success" : "bg-muted"
                  )}
                />
              )}
            </>
          );
        })}
      </div>

      {/* Step Content */}
      <div className="min-h-[360px]">{renderStep()}</div>

      {/* Navigation */}
      <div className="flex items-center gap-3 pt-2">
        <Button
          variant="outline"
          size="lg"
          className="h-16 text-base px-6"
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
              className="h-16 text-base flex-1"
              onClick={booking.previousStep}
            >
              <ChevronLeft className="w-5 h-5 mr-1" />
              Terug
            </Button>
          )}

          {booking.currentStep < 3 ? (
            <Button
              size="lg"
              className="h-16 text-base flex-1"
              onClick={booking.nextStep}
              disabled={!canGoNext()}
            >
              Volgende
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          ) : (
            <Button
              size="lg"
              className="h-16 text-base flex-1"
              onClick={handleComplete}
              disabled={isLoading || !booking.customerEmail}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <CreditCard className="w-5 h-5 mr-2" />
              )}
              Bevestig & Betaal
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SelfServiceWizard;
