import { BookingProvider, useBooking } from "./BookingContext";
import BookingModeToggle from "./BookingModeToggle";
import WizardStepIndicator from "./WizardStepIndicator";
import WizardNavigation from "./WizardNavigation";
import RouteTimeStep from "./steps/RouteTimeStep";
import VehicleStep from "./steps/VehicleStep";
import PaymentStep from "./steps/PaymentStep";
import { Card, CardContent } from "@/components/ui/card";

const BookingWizardContent = () => {
  const { currentStep } = useBooking();

  const handleComplete = () => {
    // This will be implemented with Stripe integration
    console.log("Booking completed - Stripe payment will be processed here");
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardContent className="p-6 space-y-6">
        {/* Mode Toggle - Only show on step 1 */}
        {currentStep === 1 && <BookingModeToggle />}
        
        {/* Step Indicator */}
        <WizardStepIndicator />
        
        {/* Step Content */}
        <div className="min-h-[300px]">
          {currentStep === 1 && <RouteTimeStep />}
          {currentStep === 2 && <VehicleStep />}
          {currentStep === 3 && <PaymentStep />}
        </div>
        
        {/* Navigation */}
        <WizardNavigation onComplete={handleComplete} />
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
