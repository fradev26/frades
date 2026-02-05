import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBooking } from "./BookingContext";

interface WizardNavigationProps {
  onComplete?: () => void;
  onRequestQuote?: () => void;
  isLoading?: boolean;
}

const WizardNavigation = ({ onComplete, onRequestQuote, isLoading }: WizardNavigationProps) => {
  const { 
    currentStep, 
    nextStep, 
    previousStep, 
    canProceedToStep2, 
    canProceedToStep3,
    requiresQuote,
  } = useBooking();

  const needsQuote = requiresQuote();

  const canProceed = currentStep === 1 
    ? canProceedToStep2() 
    : currentStep === 2 
      ? canProceedToStep3() && !needsQuote
      : true;

  const handleNext = () => {
    if (currentStep === 3 && onComplete) {
      onComplete();
    } else {
      nextStep();
    }
  };

  const handleRequestQuote = () => {
    if (onRequestQuote) {
      onRequestQuote();
    }
  };

  // Show quote button on step 2 when zone requires quote
  if (currentStep === 2 && needsQuote) {
    return (
      <div className="flex items-center justify-between gap-3 pt-4">
        <Button
          variant="outline"
          onClick={previousStep}
          className="flex-1"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Vorige
        </Button>
        
        <Button
          variant="taxi"
          onClick={handleRequestQuote}
          disabled={isLoading}
          className="flex-1"
        >
          <FileText className="w-4 h-4 mr-1" />
          Offerte aanvragen
        </Button>
      </div>
    );
  }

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
