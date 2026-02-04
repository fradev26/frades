import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBooking } from "./BookingContext";

interface WizardNavigationProps {
  onComplete?: () => void;
  isLoading?: boolean;
}

const WizardNavigation = ({ onComplete, isLoading }: WizardNavigationProps) => {
  const { 
    currentStep, 
    nextStep, 
    previousStep, 
    canProceedToStep2, 
    canProceedToStep3 
  } = useBooking();

  const canProceed = currentStep === 1 
    ? canProceedToStep2() 
    : currentStep === 2 
      ? canProceedToStep3() 
      : true;

  const handleNext = () => {
    if (currentStep === 3 && onComplete) {
      onComplete();
    } else {
      nextStep();
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      <Button
        variant="outline"
        onClick={previousStep}
        disabled={currentStep === 1}
        className="flex-1"
      >
        <ChevronLeft className="w-4 h-4 mr-1" />
        Vorige
      </Button>
      
      <Button
        variant="taxi"
        onClick={handleNext}
        disabled={!canProceed || isLoading}
        className="flex-1"
      >
        {currentStep === 3 ? (
          isLoading ? "Verwerken..." : "Bevestig & Betaal"
        ) : (
          <>
            Volgende
            <ChevronRight className="w-4 h-4 ml-1" />
          </>
        )}
      </Button>
    </div>
  );
};

export default WizardNavigation;
