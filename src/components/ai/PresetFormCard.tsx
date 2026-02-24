import { useState } from "react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { CalendarIcon, Search, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type PresetType = "rides" | "pricing";

interface PresetFormCardProps {
  type: PresetType;
  onSubmit: (message: string) => void;
  onCancel: () => void;
}

const RIDE_STATUSES = [
  { value: "alle", label: "Alle" },
  { value: "gepland", label: "Gepland" },
  { value: "voltooid", label: "Voltooid" },
  { value: "geannuleerd", label: "Geannuleerd" },
];

const RIDE_TYPES = [
  { value: "stadsrit", label: "Stadsrit" },
  { value: "luchthaven", label: "Luchthaven" },
  { value: "per uur", label: "Per uur" },
  { value: "evenement", label: "Evenement" },
];

function RidesForm({ onSubmit, onCancel }: Omit<PresetFormCardProps, "type">) {
  const [status, setStatus] = useState("alle");
  const [fromDate, setFromDate] = useState<Date>();
  const [toDate, setToDate] = useState<Date>();

  const handleSubmit = () => {
    const statusLabel = RIDE_STATUSES.find((s) => s.value === status)?.label ?? status;
    let msg = `Toon mijn ritten`;
    if (status !== "alle") msg += ` met status ${statusLabel}`;
    if (fromDate) msg += ` van ${format(fromDate, "d MMMM yyyy", { locale: nl })}`;
    if (toDate) msg += ` tot ${format(toDate, "d MMMM yyyy", { locale: nl })}`;
    onSubmit(msg);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">Mijn ritten filteren</h4>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          {RIDE_STATUSES.map((s) => (
            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="grid grid-cols-2 gap-2">
        <DateField label="Van" date={fromDate} onSelect={setFromDate} />
        <DateField label="Tot" date={toDate} onSelect={setToDate} />
      </div>

      <Button onClick={handleSubmit} className="w-full gap-2" size="sm">
        <Search className="h-3.5 w-3.5" />
        Zoeken
      </Button>
    </div>
  );
}

function DateField({ label, date, onSelect }: { label: string; date?: Date; onSelect: (d: Date | undefined) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn("w-full justify-start text-left font-normal text-xs h-9", !date && "text-muted-foreground")}
        >
          <CalendarIcon className="mr-1.5 h-3.5 w-3.5" />
          {date ? format(date, "dd/MM/yyyy") : label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={onSelect}
          initialFocus
          className={cn("p-3 pointer-events-auto")}
        />
      </PopoverContent>
    </Popover>
  );
}

function PricingForm({ onSubmit, onCancel }: Omit<PresetFormCardProps, "type">) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!selected) return;
    onSubmit(`Wat zijn de prijzen voor ${selected}?`);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">Prijzen bekijken</h4>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {RIDE_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setSelected(t.value)}
            className={cn(
              "rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
              selected === t.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-muted/30 text-foreground hover:bg-muted/50"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Button onClick={handleSubmit} disabled={!selected} className="w-full gap-2" size="sm">
        <ArrowRight className="h-3.5 w-3.5" />
        Bekijk prijzen
      </Button>
    </div>
  );
}

export function PresetFormCard({ type, onSubmit, onCancel }: PresetFormCardProps) {
  if (type === "rides") return <RidesForm onSubmit={onSubmit} onCancel={onCancel} />;
  if (type === "pricing") return <PricingForm onSubmit={onSubmit} onCancel={onCancel} />;
  return null;
}
