import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";

interface LocationInputProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  variant?: "pickup" | "dropoff";
}

const LocationInput = ({ label, placeholder, value, onChange, variant = "pickup" }: LocationInputProps) => {
  return (
    <div className="relative">
      <label className="block text-sm font-medium text-muted-foreground mb-2">
        {label}
      </label>
      <div className="relative">
        <div className={`absolute left-4 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${
          variant === "pickup" ? "bg-success" : "bg-primary"
        }`} />
        <Input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="pl-10"
        />
        <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
      </div>
    </div>
  );
};

export default LocationInput;
