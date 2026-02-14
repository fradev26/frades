import { useState, useCallback } from "react";
import { Elements, useStripe, useElements } from "@stripe/react-stripe-js";
import { BookingProvider, useBooking } from "./BookingContext";
import BookingModeToggle from "./BookingModeToggle";
import WizardStepIndicator from "./WizardStepIndicator";
import WizardNavigation from "./WizardNavigation";
import RouteTimeStep from "./steps/RouteTimeStep";
import VehicleStep from "./steps/VehicleStep";
import PaymentStep from "./steps/PaymentStep";
import { QuoteRequestDialog } from "./QuoteRequestDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useDemoModeEnabled } from "@/hooks/useSystemSettings";
import { stripePromise } from "@/lib/stripe";
import { toast } from "sonner";
import { Beaker } from "lucide-react";

const formatLocalISOString = (date: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  const tzOffset = -date.getTimezoneOffset();
  const tzSign = tzOffset >= 0 ? '+' : '-';
  const tzHours = pad(Math.floor(Math.abs(tzOffset) / 60));
  const tzMinutes = pad(Math.abs(tzOffset) % 60);
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${tzSign}${tzHours}:${tzMinutes}`;
};

/**
 * Inner content that uses Stripe hooks (only works inside Elements with clientSecret)
 */
const StripePaymentContent = ({ 
  clientSecret, 
  onSuccess 
}: { 
  clientSecret: string; 
  onSuccess: () => void;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isConfirming, setIsConfirming] = useState(false);

  const confirmPayment = useCallback(async () => {
    if (!stripe || !elements) return false;
    setIsConfirming(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/portal/activity?payment=success`,
      },
    });

    setIsConfirming(false);

    if (error) {
      if (error.type !== "validation_error") {
        toast.error(error.message || "Betaling mislukt");
      }
      return false;
    }
    return true;
  }, [stripe, elements]);

  // Expose confirmPayment via a custom event approach
  // We use a ref-based callback stored on window for the parent to call
  (window as any).__stripeConfirmPayment = confirmPayment;
  (window as any).__stripeIsConfirming = isConfirming;

  return <PaymentStep clientSecret={clientSecret} />;
};

const BookingWizardContent = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showQuoteDialog, setShowQuoteDialog] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const booking = useBooking();
  const { isDemoMode } = useDemoModeEnabled();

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
      bookingMode: booking.mode,
      hourlyDuration: booking.mode === "hourly" ? booking.hourlyDuration : null,
      vehicleId: booking.selectedVehicleId || null,
      price: booking.calculatedPrice,
      estimatedDistanceKm: booking.routeDistance,
      estimatedDurationMinutes: booking.routeDuration,
      stops: booking.stops.length > 0 ? booking.stops : null,
      customerEmail: booking.customerEmail,
      customerPhone: booking.customerPhone,
      walletAmountToUse: booking.walletAmountToUse,
      flightNumber: booking.flightNumber || null,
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

      // Demo mode
      if (isDemoMode) {
        const { data, error } = await supabase.functions.invoke("create-demo-ride", {
          body: checkoutData,
        });
        if (error) throw error;
        if (data?.success) {
          toast.success("Demo rit succesvol aangemaakt!");
          window.location.href = "/portal/activity?payment=success&demo=true";
        } else {
          throw new Error(data?.error || "Kon demo rit niet aanmaken");
        }
        return;
      }

      const paymentMethod = booking.selectedPaymentMethod;

      // Non-stripe payments (wallet 100%, cash, invoice)
      if (paymentMethod === "wallet" || paymentMethod === "cash" || paymentMethod === "invoice") {
        const { data, error } = await supabase.functions.invoke("create-direct-ride", {
          body: { ...checkoutData, paymentMethod },
        });
        if (error) throw error;
        if (data?.success) {
          const msg = 
            paymentMethod === "wallet" ? "Rit betaald met wallet!" :
            paymentMethod === "cash" ? "Rit aangemaakt - Contant betalen bij bestemming" :
            "Rit aangemaakt - Betaling per factuur";
          toast.success(msg);
          window.location.href = `/portal/activity?payment=success&method=${paymentMethod}`;
        } else {
          throw new Error(data?.error || "Kon rit niet aanmaken");
        }
        return;
      }

      // Stripe payment
      if (paymentMethod === "stripe") {
        // If we already have a clientSecret (PaymentElement shown), confirm payment
        if (clientSecret) {
          const confirmFn = (window as any).__stripeConfirmPayment;
          if (confirmFn) {
            await confirmFn();
          }
          setIsLoading(false);
          return;
        }

        // Saved card flow
        if (booking.savedCardId) {
          const { data: savedCard } = await supabase
            .from("payment_methods")
            .select("stripe_payment_method_id")
            .eq("id", booking.savedCardId)
            .single();

          const { data, error } = await supabase.functions.invoke("create-ride-payment-intent", {
            body: { ...checkoutData, paymentMethodId: savedCard?.stripe_payment_method_id || null },
          });
          if (error) throw error;

          if (data?.client_secret) {
            // For saved card, we can confirm directly using the Stripe instance
            const stripeInstance = await stripePromise;
            if (stripeInstance) {
              const { error: confirmError } = await stripeInstance.confirmPayment({
                clientSecret: data.client_secret,
                confirmParams: {
                  return_url: `${window.location.origin}/portal/activity?payment=success`,
                  payment_method: savedCard?.stripe_payment_method_id,
                },
              });
              if (confirmError) {
                toast.error(confirmError.message || "Betaling mislukt");
              }
            }
          }
          setIsLoading(false);
          return;
        }

        // New card - create PaymentIntent, show PaymentElement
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
      }
      
    } catch (error) {
      console.error("Error creating checkout:", error);
      toast.error("Er is een fout opgetreden bij het starten van de betaling");
    }
    setIsLoading(false);
  };

  const handleRequestQuote = () => {
    setShowQuoteDialog(true);
  };

  const handleApplePaySuccess = () => {
    window.location.href = "/portal/activity?payment=success&method=apple_pay";
  };

  // Determine content for step 3
  const renderStep3 = () => {
    if (clientSecret) {
      return (
        <Elements
          stripe={stripePromise}
          options={{
            clientSecret,
            locale: "nl",
            appearance: {
              theme: "stripe",
            },
          }}
        >
          <StripePaymentContent 
            clientSecret={clientSecret} 
            onSuccess={() => {}} 
          />
        </Elements>
      );
    }
    return (
      <PaymentStep 
        getCheckoutData={getCheckoutData}
        onApplePaySuccess={handleApplePaySuccess}
      />
    );
  };

  return (
    <>
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="p-6 space-y-6">
          {/* Demo Mode Banner */}
          {isDemoMode && (
            <Alert className="bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800">
              <Beaker className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
                🧪 DEMOMODUS - Betalingen worden gesimuleerd
              </AlertDescription>
            </Alert>
          )}
          
          {/* Mode Toggle - Only show on step 1 */}
          {booking.currentStep === 1 && <BookingModeToggle />}
          
          {/* Step Indicator */}
          <WizardStepIndicator />
          
          {/* Step Content */}
          <div className="min-h-[300px]">
            {booking.currentStep === 1 && <RouteTimeStep />}
            {booking.currentStep === 2 && <VehicleStep />}
            {booking.currentStep === 3 && renderStep3()}
          </div>
          
          {/* Navigation */}
          <WizardNavigation 
            onComplete={handleComplete} 
            onRequestQuote={handleRequestQuote}
            isLoading={isLoading} 
          />
        </CardContent>
      </Card>

      {/* Quote Request Dialog for Zone 5 */}
      <QuoteRequestDialog 
        open={showQuoteDialog} 
        onOpenChange={setShowQuoteDialog} 
      />
    </>
  );
};

const BookingWizard = () => {
  return (
    <BookingProvider>
      <BookingWizardContent />
    </BookingProvider>
  );
};

export default BookingWizard;
