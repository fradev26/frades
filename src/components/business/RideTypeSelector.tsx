import { Car, Plane, Briefcase, Route } from "lucide-react";
import { cn } from "@/lib/utils";

export type RideType = "standard" | "airport" | "executive_half" | "executive_full" | "complex";

interface RideTypeSelectorProps {
  value: RideType | null;
  onChange: (type: RideType) => void;
}

const rideTypes = [
  {
    type: "standard" as RideType,
    label: "Stadsrit",
    subtitle: "Vanaf €95",
    icon: Car,
  },
  {
    type: "airport" as RideType,
    label: "Luchthaven",
    subtitle: "Vaste prijs",
    icon: Plane,
  },
  {
    type: "complex" as RideType,
    label: "Complexe Rit",
    subtitle: "Op maat",
    icon: Route,
  },
  {
    type: "executive_half" as RideType,
    label: "Executive Halve Dag",
    subtitle: "€360",
    icon: Briefcase,
  },
  {
    type: "executive_full" as RideType,
    label: "Executive Volledige Dag",
    subtitle: "€690",
    icon: Briefcase,
  },
];

export function RideTypeSelector({ value, onChange }: RideTypeSelectorProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      {rideTypes.map(({ type, label, subtitle, icon: Icon }) => (
        <button
          key={type}
          onClick={() => onChange(type)}
          className={cn(
            "flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 transition-all duration-200 text-center min-h-[140px]",
            type.startsWith("executive") && "col-span-1",
            value === type
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-card hover:border-primary/50 hover:bg-secondary text-foreground"
          )}
        >
          <Icon className={cn("h-8 w-8", value === type ? "text-primary" : "text-muted-foreground")} />
          <div>
            <p className="font-semibold text-sm">{label}</p>
            <p className={cn("text-xs mt-1", value === type ? "text-primary/80" : "text-muted-foreground")}>
              {subtitle}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
