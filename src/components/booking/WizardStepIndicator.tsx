import { MapPin, Car, CreditCard, Check } from "lucide-react";
import { useBooking } from "./BookingContext";
import { cn } from "@/lib/utils";

const steps = [
  { step: 1, label: "Route &\nTime", icon: MapPin },
  { step: 2, label: "Vehicle", icon: Car },
  { step: 3, label: "Payment", icon: CreditCard },
] as const;

const WizardStepIndicator = () => {
  const { currentStep } = useBooking();

  return (
    <div className="flex items-center justify-center w-full">
      {steps.map(({ step, label, icon: Icon }, index) => {
        const isActive = currentStep === step;
        const isCompleted = currentStep > step;
        
        return (
          <div key={step} className="flex items-center">
            {/* Step circle with label */}
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 shrink-0",
                  isActive && "bg-foreground text-background shadow-lg scale-105",
                  isCompleted && "bg-success text-success-foreground shadow-md",
                  !isActive && !isCompleted && "bg-secondary text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="w-5 h-5 animate-in zoom-in-50 duration-300" />
                ) : (
                  <Icon className="w-5 h-5" />
                )}
              </div>
              <span
                className={cn(
                  "text-sm font-medium whitespace-pre-line leading-tight hidden sm:block",
                  isActive && "text-foreground",
                  isCompleted && "text-foreground",
                  !isActive && !isCompleted && "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </div>
            
            {/* Connector line */}
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "w-8 md:w-12 h-0.5 mx-3 transition-all duration-500",
                  currentStep > step 
                    ? "bg-success" 
                    : "bg-border"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default WizardStepIndicator;
