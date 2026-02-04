import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { User } from "lucide-react";

interface Driver {
  id: string;
  profile: {
    full_name: string | null;
    email: string;
  } | null;
}

interface DriverSelectorProps {
  drivers: Driver[];
  selectedDriverId: string | null;
  onSelect: (driverId: string | null) => void;
  isLoading: boolean;
}

export const DriverSelector = ({
  drivers,
  selectedDriverId,
  onSelect,
  isLoading,
}: DriverSelectorProps) => {
  if (isLoading) {
    return <Skeleton className="h-10 w-full max-w-sm" />;
  }

  return (
    <div className="flex items-center gap-3">
      <User className="h-5 w-5 text-muted-foreground" />
      <Select
        value={selectedDriverId || ""}
        onValueChange={(value) => onSelect(value || null)}
      >
        <SelectTrigger className="w-full max-w-sm">
          <SelectValue placeholder="Selecteer een chauffeur..." />
        </SelectTrigger>
        <SelectContent>
          {drivers.map((driver) => (
            <SelectItem key={driver.id} value={driver.id}>
              {driver.profile?.full_name || driver.profile?.email || "Onbekende chauffeur"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
