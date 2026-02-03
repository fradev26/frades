import { MapPin, Car, CreditCard, Check } from "lucide-react";
import { useBooking } from "./BookingContext";
import { cn } from "@/lib/utils";

const steps = [
  { step: 1, label: "Route & Time", icon: MapPin },
  { step: 2, label: "Vehicle", icon: Car },
  { step: 3, label: "Payment", icon: CreditCard },
] as const;

const WizardStepIndicator = () => {
  const { currentStep } = useBooking();

  return (
    <div className="flex items-center justify-between w-full gap-2">
      {steps.map(({ step, label, icon: Icon }, index) => {
        const isActive = currentStep === step;
        const isCompleted = currentStep > step;
        
        return (
          <div key={step} className="flex items-center flex-1">
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200",
                  isActive && "bg-foreground text-background",
                  isCompleted && "bg-muted text-muted-foreground",
                  !isActive && !isCompleted && "bg-secondary text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>
              <span
                className={cn(
                  "text-sm font-medium hidden sm:block",
                  isActive && "text-foreground",
                  !isActive && "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </div>
            
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-0.5 mx-3",
                  currentStep > step ? "bg-foreground" : "bg-border"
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
