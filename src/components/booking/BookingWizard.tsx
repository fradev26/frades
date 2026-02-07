import { useState } from "react";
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
import { toast } from "sonner";
import { format } from "date-fns";
import { Beaker } from "lucide-react";

const BookingWizardContent = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showQuoteDialog, setShowQuoteDialog] = useState(false);
  const booking = useBooking();
  const { isDemoMode } = useDemoModeEnabled();

  const handleComplete = async () => {
    setIsLoading(true);
    
    try {
      // Get pickup datetime
      const pickupDateTime = booking.getPickupDateTime();
      if (!pickupDateTime) {
        toast.error("Selecteer een datum en tijd");
        setIsLoading(false);
        return;
      }

      // Validate required fields
      if (!booking.customerEmail) {
        toast.error("E-mailadres is verplicht");
        setIsLoading(false);
        return;
      }

      if (!booking.calculatedPrice || booking.calculatedPrice <= 0) {
        toast.error("Prijs kon niet berekend worden");
        setIsLoading(false);
        return;
      }

      // Prepare checkout data
      // Format datetime in ISO format preserving local timezone offset
      const formatLocalISOString = (date: Date): string => {
        const pad = (n: number) => n.toString().padStart(2, '0');
        const year = date.getFullYear();
        const month = pad(date.getMonth() + 1);
        const day = pad(date.getDate());
        const hours = pad(date.getHours());
        const minutes = pad(date.getMinutes());
        const seconds = pad(date.getSeconds());
        // Get timezone offset in hours and minutes
        const tzOffset = -date.getTimezoneOffset();
        const tzSign = tzOffset >= 0 ? '+' : '-';
        const tzHours = pad(Math.floor(Math.abs(tzOffset) / 60));
        const tzMinutes = pad(Math.abs(tzOffset) % 60);
        return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${tzSign}${tzHours}:${tzMinutes}`;
      };

      const checkoutData = {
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

      // Check if demo mode is enabled
      if (isDemoMode) {
        // Call the demo ride edge function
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
      } else {
        // Route based on payment method
        const paymentMethod = booking.selectedPaymentMethod;
        
        if (paymentMethod === "wallet" || paymentMethod === "cash" || paymentMethod === "invoice") {
          // For wallet (100%), cash, and invoice: create ride directly without Stripe
          const directRideData = {
            ...checkoutData,
            paymentMethod: paymentMethod,
          };

          const { data, error } = await supabase.functions.invoke("create-direct-ride", {
            body: directRideData,
          });

          if (error) throw error;

          if (data?.success) {
            const successMessage = 
              paymentMethod === "wallet" ? "Rit betaald met wallet!" :
              paymentMethod === "cash" ? "Rit aangemaakt - Contant betalen bij bestemming" :
              "Rit aangemaakt - Betaling per factuur";
            
            toast.success(successMessage);
            window.location.href = `/portal/activity?payment=success&method=${paymentMethod}`;
          } else {
            throw new Error(data?.error || "Kon rit niet aanmaken");
          }
        } else {
          // For Stripe (card): use Stripe checkout
          const { data, error } = await supabase.functions.invoke("create-ride-checkout", {
            body: checkoutData,
          });

          if (error) throw error;

          if (data?.url) {
            // Redirect to Stripe Checkout
            window.location.href = data.url;
          } else {
            throw new Error("Geen checkout URL ontvangen");
          }
        }
      }
      
    } catch (error) {
      console.error("Error creating checkout:", error);
      toast.error("Er is een fout opgetreden bij het starten van de betaling");
      setIsLoading(false);
    }
  };

  const handleRequestQuote = () => {
    setShowQuoteDialog(true);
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
            {booking.currentStep === 3 && <PaymentStep />}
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
