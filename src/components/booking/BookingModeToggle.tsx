import { Car, Clock } from "lucide-react";
import { useBooking, BookingMode } from "./BookingContext";
import { cn } from "@/lib/utils";

const BookingModeToggle = () => {
  const { mode, setMode } = useBooking();

  const modes: { value: BookingMode; label: string; icon: typeof Car }[] = [
    { value: "route", label: "Route", icon: Car },
    { value: "hourly", label: "Hour", icon: Clock },
  ];

  return (
    <div className="flex w-full rounded-full bg-secondary p-1">
      {modes.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          onClick={() => setMode(value)}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-medium transition-all duration-200",
            mode === value
              ? "bg-foreground text-background shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="w-4 h-4" />
          {label}
        </button>
      ))}
    </div>
  );
};

export default BookingModeToggle;
