import { useState } from "react";
import { BookingProvider, useBooking } from "./BookingContext";
import BookingModeToggle from "./BookingModeToggle";
import WizardStepIndicator from "./WizardStepIndicator";
import WizardNavigation from "./WizardNavigation";
import RouteTimeStep from "./steps/RouteTimeStep";
import VehicleStep from "./steps/VehicleStep";
import PaymentStep from "./steps/PaymentStep";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { sendCustomerEmail } from "@/hooks/useBookingEmail";
import { toast } from "sonner";

const BookingWizardContent = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const booking = useBooking();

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
      
      // Create ride in database
      const rideData = {
        customer_id: user?.id || null,
        customer_email: booking.customerEmail,
        customer_phone: booking.customerPhone,
        pickup_location: booking.pickupAddress,
        dropoff_location: booking.destinationAddress || booking.pickupAddress,
        pickup_time: pickupDateTime.toISOString(),
        pickup_lat: booking.pickupCoords?.lat || null,
        pickup_lng: booking.pickupCoords?.lng || null,
        dropoff_lat: booking.destinationCoords?.lat || null,
        dropoff_lng: booking.destinationCoords?.lng || null,
        booking_mode: booking.mode,
        hourly_duration: booking.mode === "hourly" ? booking.hourlyDuration : null,
        vehicle_id: booking.selectedVehicleId || null,
        price: booking.calculatedPrice,
        estimated_distance_km: booking.routeDistance,
        estimated_duration_minutes: booking.routeDuration,
        stops: booking.stops.length > 0 ? JSON.parse(JSON.stringify(booking.stops)) : null,
        payment_method: booking.selectedPaymentMethod,
        wallet_amount_used: booking.walletAmountToUse,
        status: "pending" as const,
        payment_status: "pending",
      };

      const { data: ride, error } = await supabase
        .from("rides")
        .insert([rideData])
        .select()
        .single();

      if (error) throw error;

      // Send booking confirmation email
      await sendCustomerEmail({
        type: "booking_confirmation",
        ride_id: ride.id,
        user_id: user?.id,
      });

      toast.success("Boeking succesvol aangemaakt! U ontvangt een bevestigingsmail.");
      
      // Reset booking form
      booking.resetBooking();
      
    } catch (error) {
      console.error("Error creating booking:", error);
      toast.error("Er is een fout opgetreden bij het aanmaken van uw boeking");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardContent className="p-6 space-y-6">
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
        <WizardNavigation onComplete={handleComplete} isLoading={isLoading} />
      </CardContent>
    </Card>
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
