import { Car, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBooking, BookingMode } from "./BookingContext";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const BookingModeToggle = () => {
  const { mode, setMode } = useBooking();
  const { t } = useTranslation('booking');

  const modes: { value: BookingMode; label: string; icon: typeof Car; tooltip: string }[] = [
    { 
      value: "route", 
      label: t('routeMode'), 
      icon: Car,
      tooltip: t('routeModeDesc')
    },
    { 
      value: "hourly", 
      label: t('hourlyMode'), 
      icon: Clock,
      tooltip: t('hourlyModeDesc')
    },
  ];

  return (
    <TooltipProvider>
      <div className="flex w-full rounded-lg bg-secondary p-1">
        {modes.map(({ value, label, icon: Icon, tooltip }) => (
          <Tooltip key={value}>
            <TooltipTrigger asChild>
              <button
                onClick={() => setMode(value)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200",
                  mode === value
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="bg-popover text-popover-foreground">
              <p className="text-xs">{tooltip}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
};

export default BookingModeToggle;
