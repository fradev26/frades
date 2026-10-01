import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatInTimeZone } from "date-fns-tz";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const TZ = "Europe/Brussels";
const fmt = (iso: string | null | undefined) => (iso ? formatInTimeZone(new Date(iso), TZ, "dd/MM/yyyy HH:mm:ss") : "—");

type Preview = {
  event: string;
  ok: boolean;
  errors?: string[];
  sources?: { vertrekpunt: string; aankomstpunt: string; afstand: string } | null;
  ride?: Record<string, any>;
};
type Result = { outcome?: string; codes?: string[]; response?: unknown; errors?: string[]; error?: string };

async function invokeCorrection(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("chiron-dispatch", { body: { correction: body } });
  if (error) {
    let details: any = null;
    if (error instanceof FunctionsHttpError) {
      try { details = await error.context.json(); } catch { /* ignore */ }
    }
    return details ?? { error: error.message };
  }
  return data;
}

const explain = (resp: unknown): string => {
  try {
    const s = JSON.stringify(resp);
    return s.length > 600 ? s.slice(0, 600) + "…" : s;
  } catch { return String(resp); }
};

export const ChironCorrectionSection = ({ rideId, isDirty }: { rideId: string; isDirty: boolean }) => {
  const qc = useQueryClient();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const { data: history } = useQuery({
    queryKey: ["chiron-corrections", rideId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chiron_corrections")
        .select("id, created_at, reason, outcome, codes, event_type")
        .eq("ride_id", rideId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const reasonOk = reason.trim().length >= 10;

  const loadPreview = async () => {
    setLoading(true);
    setResult(null);
    const res = await invokeCorrection({ ride_id: rideId, reason: reason.trim(), preview: true });
    if (res?.error) {
      setLoading(false);
      toast.error(res.error);
      return;
    }
    const { data: ride } = await supabase
      .from("rides")
      .select("started_at, completed_at, actual_distance_km, distance_source, price, actual_start_lat, actual_start_lng, actual_end_lat, actual_end_lng, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng")
      .eq("id", rideId)
      .maybeSingle();
    setPreview({ ...res, ride: ride ?? {} });
    setLoading(false);
  };

  const send = async () => {
    setLoading(true);
    const res = await invokeCorrection({ ride_id: rideId, reason: reason.trim(), preview: false });
    setResult(res);
    setPreview(null);
    setLoading(false);
    qc.invalidateQueries({ queryKey: ["chiron-corrections", rideId] });
    if (res?.outcome === "sent" || res?.outcome === "sent_with_warnings") setReason("");
  };

  const r = preview?.ride ?? {};
  const startCoord = r.actual_start_lat != null ? [r.actual_start_lat, r.actual_start_lng] : [r.pickup_lat, r.pickup_lng];
  const endCoord = r.actual_end_lat != null ? [r.actual_end_lat, r.actual_end_lng] : [r.dropoff_lat, r.dropoff_lng];

  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Correctie naar Chiron</h3>
      <div className="space-y-2">
        <Label htmlFor="chiron-reason">Reden van correctie</Label>
        <Textarea id="chiron-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
          placeholder="Bv. afstand manueel gecorrigeerd na controle rittenblad" />
        {reason && !reasonOk && <p className="text-xs text-destructive">Minstens 10 tekens.</p>}
      </div>
      {isDirty && <p className="text-xs text-muted-foreground">Sla eerst de wijzigingen aan de rit op.</p>}
      <Button type="button" variant="outline" disabled={isDirty || !reasonOk || loading} onClick={loadPreview}>
        {loading && !preview ? "Bezig..." : "Correctie naar Chiron versturen"}
      </Button>

      {result && (
        <div className="rounded-md bg-muted p-3 text-sm">
          {result.outcome === "sent" && <p className="font-medium">Verwerkt</p>}
          {result.outcome === "sent_with_warnings" && (
            <p><span className="font-medium">Verwerkt met opmerkingen:</span> {(result.codes ?? []).join(", ")} — {explain(result.response)}</p>
          )}
          {result.outcome && !["sent", "sent_with_warnings"].includes(result.outcome) && (
            <p className="text-destructive">Fout ({result.outcome}): {result.errors?.join("; ") || explain(result.response)}</p>
          )}
          {!result.outcome && <p className="text-destructive">Fout: {result.error ?? explain(result)}</p>}
        </div>
      )}

      {history && history.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Eerdere correcties</p>
          <ul className="space-y-1 text-xs">
            {history.map((h) => (
              <li key={h.id} className="border-b border-border pb-1">
                {fmt(h.created_at)} · {h.event_type} · <span className="font-medium">{h.outcome ?? "—"}</span>
                {h.codes?.length ? ` · ${h.codes.join(", ")}` : ""}
                <div className="text-muted-foreground">{h.reason}</div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <AlertDialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Correctie bevestigen</AlertDialogTitle>
            <AlertDialogDescription>Dit bericht wordt naar Chiron-productie verstuurd.</AlertDialogDescription>
          </AlertDialogHeader>
          {preview && (
            <div className="space-y-1 text-sm">
              <p><span className="text-muted-foreground">Event:</span> {preview.event}</p>
              <p><span className="text-muted-foreground">Vertrek:</span> {fmt(r.started_at)}</p>
              <p><span className="text-muted-foreground">Aankomst:</span> {fmt(r.completed_at)}</p>
              <p><span className="text-muted-foreground">Afstand:</span> {r.actual_distance_km ?? "—"} km ({preview.sources?.afstand ?? "—"})</p>
              <p><span className="text-muted-foreground">Prijs:</span> € {r.price ?? "—"}</p>
              <p><span className="text-muted-foreground">Vertrekpunt:</span> {startCoord.join(", ")} ({preview.sources?.vertrekpunt ?? "—"})</p>
              <p><span className="text-muted-foreground">Aankomstpunt:</span> {endCoord.join(", ")} ({preview.sources?.aankomstpunt ?? "—"})</p>
              {!preview.ok && (
                <div className="rounded-md border border-destructive p-2 text-destructive">
                  <p className="font-medium">Validatiefouten — er wordt niets verstuurd:</p>
                  <ul className="list-disc pl-4">{preview.errors?.map((e) => <li key={e}>{e}</li>)}</ul>
                </div>
              )}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <Button type="button" disabled={!preview?.ok || loading} onClick={send}>
              {loading ? "Versturen..." : "Bevestigen en versturen"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
