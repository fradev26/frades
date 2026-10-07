import { AlertTriangle, Navigation, Loader2, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface GpsResult {
  km: number;
  valid: boolean;
  reason: string;
  points: number;
}

interface Props {
  gps: GpsResult | null;
  gpsLoading: boolean;
  manualKm: string;
  onManualKm: (v: string) => void;
  kmError: string | null;
  needsTimes?: boolean;
  needsStart?: boolean;
  manualStart?: string;
  onManualStart?: (v: string) => void;
  manualEnd?: string;
  onManualEnd?: (v: string) => void;
  timeError?: string | null;
  lateWarning?: boolean;
  routeKm?: number | null;
  routeLoading?: boolean;
}

/** Werkelijke afstand (GPS of verplicht manueel) en werkelijke tijden voor vergeten ritten. */
export const ActualRideFields = (p: Props) => {
  const maxLocal = (() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  })();

  return (
    <div className="space-y-4">
      {/* Afstand */}
      <div className="rounded-lg border border-border p-4 space-y-2">
        {p.gpsLoading ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> GPS-afstand berekenen…
          </p>
        ) : p.gps?.valid ? (
          <p className="text-sm font-medium flex items-center gap-2">
            <Navigation className="w-4 h-4 text-primary" />
            Afstand (GPS): {p.gps.km.toFixed(1).replace(".", ",")} km
          </p>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="manual-km" className="text-sm font-medium">Gereden kilometers *</Label>
            {p.routeLoading ? (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" /> Routeafstand berekenen…
              </p>
            ) : p.routeKm != null ? (
              <p className="text-xs text-muted-foreground">
                Afstand volgens geplande route: {p.routeKm.toFixed(1).replace(".", ",")} km — pas aan indien nodig.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                GPS-gegevens onvolledig, geef de gereden kilometers in.
                {p.gps?.reason && p.gps.reason !== "ok" ? ` (${p.gps.reason})` : ""}
              </p>
            )}
            <Input
              id="manual-km"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0.1"
              max="1000"
              value={p.manualKm}
              onChange={(e) => p.onManualKm(e.target.value)}
              placeholder="bv. 8,9"
              className="text-base"
            />
            {p.manualKm !== "" && p.kmError && <p className="text-xs text-destructive">{p.kmError}</p>}
          </div>
        )}
      </div>

      {/* Werkelijke tijden */}
      {p.needsTimes && (
        <div className="rounded-lg border border-border p-4 space-y-3">
          <p className="text-sm font-semibold flex items-center gap-2"><Clock className="w-4 h-4" /> Werkelijke tijden</p>
          {p.needsStart && (
            <div className="space-y-1">
              <Label htmlFor="manual-start" className="text-sm">Vertrektijd *</Label>
              <Input id="manual-start" type="datetime-local" max={maxLocal} value={p.manualStart}
                onChange={(e) => p.onManualStart?.(e.target.value)} className="text-base" />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="manual-end" className="text-sm">Aankomsttijd *</Label>
            <Input id="manual-end" type="datetime-local" max={maxLocal} value={p.manualEnd}
              onChange={(e) => p.onManualEnd?.(e.target.value)} className="text-base" />
          </div>
          {p.timeError && (p.manualStart || p.manualEnd) && <p className="text-xs text-destructive">{p.timeError}</p>}
          {p.lateWarning && (
            <p className="text-xs text-destructive flex gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Deze rit moet binnen 5 dagen aan de overheid gemeld worden; rond onmiddellijk af.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
