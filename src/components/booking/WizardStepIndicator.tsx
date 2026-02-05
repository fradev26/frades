import { MapPin, Car, CreditCard, Check } from "lucide-react";
import { useBooking } from "./BookingContext";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

const steps = [
  { step: 1, icon: MapPin, label: "Route" },
  { step: 2, icon: Car, label: "Voertuig" },
  { step: 3, icon: CreditCard, label: "Betaling" },
] as const;

const WizardStepIndicator = () => {
  const { currentStep } = useBooking();
  
  // Calculate progress percentage
  const progressPercentage = ((currentStep - 1) / (steps.length - 1)) * 100;

  return (
    <div className="w-full space-y-3">
      {/* Progress bar */}
      <Progress value={progressPercentage} className="h-1.5" />
      
      {/* Step indicators with labels */}
      <div className="flex items-center justify-between w-full">
        {steps.map(({ step, icon: Icon, label }) => {
          const isActive = currentStep === step;
          const isCompleted = currentStep > step;
          
          return (
            <div key={step} className="flex flex-col items-center gap-1.5">
              {/* Step icon */}
              <div
                className={cn(
                  "w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-300 shrink-0",
                  isActive && "bg-foreground text-background shadow-lg scale-105",
                  isCompleted && "bg-success text-success-foreground shadow-md",
                  !isActive && !isCompleted && "bg-secondary text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4 animate-in zoom-in-50 duration-300" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>
              
              {/* Step label */}
              <span 
                className={cn(
                  "text-xs font-medium transition-colors",
                  isActive && "text-foreground",
                  isCompleted && "text-success",
                  !isActive && !isCompleted && "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WizardStepIndicator;
