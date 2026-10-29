import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gauge } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { checkOdometer, kmRequired, parseKm } from "@/lib/odometer";

export interface OdometerState { start: string; end: string; vehicleId: string }
export const emptyOdometer: OdometerState = { start: "", end: "", vehicleId: "" };
export const odometerFrom = (r: { odometer_start?: number | null; odometer_end?: number | null; vehicle_id?: string | null } | null | undefined): OdometerState => ({
  start: r?.odometer_start != null ? String(r.odometer_start) : "",
  end: r?.odometer_end != null ? String(r.odometer_end) : "",
  vehicleId: r?.vehicle_id ?? "",
});
/** Checks the form state; `required` only applies to new receipts in the driver app. */
export const checkOdometerState = (s: OdometerState, date: string, required: boolean) =>
  checkOdometer(parseKm(s.start), parseKm(s.end), date, required && kmRequired(date));

export function OdometerFields({ value, onChange, date, driverId, required }: {
  value: OdometerState; onChange: (v: OdometerState) => void; date: string; driverId?: string; required: boolean;
}) {
  const { data: vehicles = [] } = useQuery({
    queryKey: ["receipt-vehicles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicles").select("id, license_plate, brand, model").order("license_plate");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: defaultVehicle } = useQuery({
    queryKey: ["driver-default-vehicle", driverId],
    enabled: !!driverId,
    queryFn: async () => {
      const { data } = await supabase.from("drivers").select("vehicle_id").eq("id", driverId!).maybeSingle();
      return data?.vehicle_id ?? null;
    },
  });
  useEffect(() => {
    if (!value.vehicleId && defaultVehicle) onChange({ ...value, vehicleId: defaultVehicle });
  }, [defaultVehicle, value, onChange]);

  const isRequired = required && kmRequired(date);
  const check = checkOdometerState(value, date, required);
  const touched = !!value.start || !!value.end;
  return (
    <div className="space-y-2">
      <Label>Kilometerstand {isRequired ? "" : "(optioneel)"}</Label>
      <Select value={value.vehicleId} onValueChange={(v) => onChange({ ...value, vehicleId: v })}>
        <SelectTrigger><SelectValue placeholder="Kies wagen" /></SelectTrigger>
        <SelectContent>
          {vehicles.map((v) => <SelectItem key={v.id} value={v.id}>{[v.brand, v.model].filter(Boolean).join(" ")} ({v.license_plate})</SelectItem>)}
        </SelectContent>
      </Select>
      <div className="grid grid-cols-2 gap-2">
        <div className="relative">
          <Gauge className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input inputMode="numeric" placeholder="Begin" value={value.start} onChange={(e) => onChange({ ...value, start: e.target.value })} className="pl-10" />
        </div>
        <Input inputMode="numeric" placeholder="Einde" value={value.end} onChange={(e) => onChange({ ...value, end: e.target.value })} />
      </div>
      {check.km != null && <p className="text-sm text-muted-foreground">Gereden: {new Intl.NumberFormat("nl-BE").format(check.km)} km</p>}
      {check.error && (touched || isRequired) && <p className="text-sm text-destructive">{check.error}</p>}
      {check.warning && <p className="text-sm text-muted-foreground">{check.warning}</p>}
      {isRequired && !value.vehicleId && <p className="text-sm text-destructive">Kies de wagen</p>}
    </div>
  );
}
