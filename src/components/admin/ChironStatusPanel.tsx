import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { formatInTimeZone } from "date-fns-tz";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { XCircle, RefreshCw, Loader2, MinusCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { isOldAppRide } from "@/lib/oldApp";

type EventType = "vertrek" | "aankomst";
type Outbox = {
  id: string; ride_id: string; event_type: EventType; status: string; attempts: number;
  next_attempt_at: string; last_error_code: string | null; last_error_message: string | null;
  last_http_status: number | null; sent_at: string | null;
};
type Correction = { id: string; ride_id: string; event_type: string; outcome: string | null; created_at: string };
type RideRow = {
  id: string; status: string; pickup_location: string; dropoff_location: string; pickup_time: string;
  started_at: string | null; time_source: string | null; driverName: string | null;
  vertrek?: Outbox; aankomst?: Outbox; legacyOk: Set<string>; corrections: Correction[];
};

const TZ = "Europe/Brussels";
const fmt = (iso: string | null | undefined, f = "dd/MM HH:mm") => (iso ? formatInTimeZone(new Date(iso), TZ, f) : "—");
const SENT = ["sent", "sent_with_warnings"];

type View = { label: string; tone: "ok" | "warn" | "bad" | "muted"; detail?: string; retry: boolean; sent: boolean };

function viewFor(ob: Outbox | undefined, other: Outbox | undefined, legacyOk: boolean): View {
  if (!ob) return legacyOk
    ? { label: "Verstuurd (oude verzending)", tone: "ok", retry: false, sent: true }
    : { label: "Niet in wachtrij", tone: "muted", retry: false, sent: false };
  switch (ob.status) {
    case "sent": return { label: "Verstuurd", tone: "ok", detail: fmt(ob.sent_at), retry: false, sent: true };
    case "sent_with_warnings": return {
      label: ob.last_error_code === "CORRECTIE" ? "Verstuurd via correctie" : "Verstuurd met opmerkingen",
      tone: "warn", detail: [ob.last_error_code, ob.last_error_message].filter(Boolean).join(" — "), retry: false, sent: true,
    };
    case "invalid": return { label: "Ongeldig", tone: "bad", detail: ob.last_error_message ?? undefined, retry: true, sent: false };
    case "rejected": return { label: "Afgekeurd", tone: "bad", detail: [ob.last_error_code, ob.last_error_message].filter(Boolean).join(" — "), retry: true, sent: false };
    case "expired": return { label: "Vervallen", tone: "bad", detail: ob.last_error_message ?? undefined, retry: false, sent: false };
    case "pending":
    case "sending": {
      if (ob.event_type === "aankomst" && !(other && ["sent", "sent_with_warnings", "rejected", "expired"].includes(other.status)))
        return { label: "Wacht op vertrek", tone: "muted", retry: false, sent: false };
      return { label: ob.status === "sending" ? "Bezig met versturen" : "In wachtrij", tone: "muted",
        detail: `volgende poging om ${fmt(ob.next_attempt_at, "HH:mm:ss")}${ob.last_error_message ? ` — ${ob.last_error_message}` : ""}`,
        retry: ob.status === "pending", sent: false };
    }
    default: return { label: ob.status, tone: "muted", retry: false, sent: false };
  }
}

const toneClass: Record<View["tone"], string> = {
  ok: "bg-foreground text-background hover:bg-foreground",
  warn: "border-foreground",
  bad: "",
  muted: "",
};

export function ChironStatusPanel() {
  const [rides, setRides] = useState<RideRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [highlightedKey, setHighlightedKey] = useState<string | null>(null);
  const [deepLinkError, setDeepLinkError] = useState<{ ride_id?: string; event_type?: string; reason: string } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const panelRef = useRef<HTMLDivElement>(null);
  const autoRetryDoneRef = useRef(false);

  const load = async () => {
    setLoading(true);
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const [recentRes, openRes] = await Promise.all([
      supabase.from("rides").select("id").in("status", ["in_progress", "completed"]).gte("pickup_time", since).limit(200),
      supabase.from("chiron_outbox").select("ride_id").not("status", "in", "(sent,sent_with_warnings)"),
    ]);
    if (recentRes.error || openRes.error) {
      toast.error("Kon Chiron-status niet laden");
      setLoading(false);
      return;
    }
    const ids = Array.from(new Set([...(recentRes.data ?? []).map((r) => r.id), ...(openRes.data ?? []).map((r) => r.ride_id)]));
    if (!ids.length) { setRides([]); setLoading(false); return; }

    const [ridesRes, outRes, logRes, corrRes] = await Promise.all([
      supabase.from("rides")
        .select("id, status, pickup_location, dropoff_location, pickup_time, started_at, time_source, driver:drivers!rides_driver_id_fkey(profile:profiles!drivers_profile_id_fkey(full_name))")
        .in("id", ids).order("pickup_time", { ascending: false }),
      supabase.from("chiron_outbox")
        .select("id, ride_id, event_type, status, attempts, next_attempt_at, last_error_code, last_error_message, last_http_status, sent_at")
        .in("ride_id", ids),
      supabase.from("chiron_logs").select("ride_id, event_type").in("ride_id", ids).eq("success", true),
      supabase.from("chiron_corrections").select("id, ride_id, event_type, outcome, created_at").in("ride_id", ids).order("created_at", { ascending: false }),
    ]);
    const outs = (outRes.data ?? []) as Outbox[];
    const merged: RideRow[] = (ridesRes.data ?? []).map((r: any) => ({
      id: r.id, status: r.status, pickup_location: r.pickup_location, dropoff_location: r.dropoff_location,
      pickup_time: r.pickup_time, started_at: r.started_at, time_source: r.time_source,
      driverName: r.driver?.profile?.full_name ?? null,
      vertrek: outs.find((o) => o.ride_id === r.id && o.event_type === "vertrek"),
      aankomst: outs.find((o) => o.ride_id === r.id && o.event_type === "aankomst"),
      legacyOk: new Set((logRes.data ?? []).filter((l) => l.ride_id === r.id).map((l) => l.event_type)),
      corrections: ((corrRes.data ?? []) as Correction[]).filter((c) => c.ride_id === r.id),
    }));
    setRides(merged);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const retry = async (outboxId: string) => {
    setRetryingId(outboxId);
    try {
      const { error } = await supabase.rpc("chiron_retry_outbox", { p_outbox_id: outboxId });
      if (error) throw error;
      toast.success("Opnieuw in de wachtrij gezet; de verzender wordt aangestoten");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Onbekende fout");
    } finally {
      setRetryingId(null);
    }
  };

  const openCorrection = (rideId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("edit_ride", rideId);
    setSearchParams(next);
  };

  // Deeplink uit e-mail: ?chiron_retry=<ride_id>&chiron_event=<vertrek|aankomst>
  useEffect(() => {
    if (loading || autoRetryDoneRef.current) return;
    const ride_id = searchParams.get("chiron_retry");
    const event_type = searchParams.get("chiron_event");
    if (!ride_id && !event_type) return;
    autoRetryDoneRef.current = true;
    const next = new URLSearchParams(searchParams);
    next.delete("chiron_retry");
    next.delete("chiron_event");
    setSearchParams(next, { replace: true });

    const fail = (reason: string, title = "Ongeldige retry-link") => {
      toast.error(title, { description: reason });
      setDeepLinkError({ ride_id: ride_id ?? undefined, event_type: event_type ?? undefined, reason });
    };
    if (!ride_id || !event_type) return fail(!ride_id ? "Rit-ID ontbreekt in de e-maillink (chiron_retry)." : "Event-type ontbreekt in de e-maillink (chiron_event).");
    if (event_type !== "vertrek" && event_type !== "aankomst") return fail(`Onbekend event-type "${event_type}". Verwacht: vertrek of aankomst.`);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ride_id)) return fail("Rit-ID heeft een ongeldig formaat.");

    const ride = rides.find((r) => r.id === ride_id);
    const ob = ride?.[event_type as EventType];
    if (!ride || !ob) return fail("Geen wachtrij-bericht gevonden voor deze rit en dit event.", "Rit niet gevonden");
    const v = viewFor(ob, event_type === "aankomst" ? ride.vertrek : ride.aankomst, false);
    const key = `${ride_id}:${event_type}`;
    setHighlightedKey(key);
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!v.retry) {
      toast.info(`Geen herhaling nodig: ${v.label}`);
    } else {
      setDeepLinkError(null);
      toast.info(`Automatische retry vanuit e-mail gestart voor ${event_type}…`);
      retry(ob.id);
    }
    const t = setTimeout(() => setHighlightedKey(null), 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const renderStatus = (ride: RideRow, event: EventType, expected: boolean) => {
    const ob = ride[event];
    if (!expected && !ob) {
      return <div className="flex items-center gap-1 text-muted-foreground text-xs"><MinusCircle className="h-3.5 w-3.5" /><span>n.v.t.</span></div>;
    }
    const v = viewFor(ob, event === "aankomst" ? ride.vertrek : ride.aankomst, ride.legacyOk.has(event));
    const corr = ride.corrections.filter((c) => c.event_type === event);
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={v.tone === "bad" ? "destructive" : "outline"} className={`text-xs ${toneClass[v.tone]}`}>{v.label}</Badge>
          {ob && <span className="text-xs text-muted-foreground">{ob.attempts} poging{ob.attempts === 1 ? "" : "en"}</span>}
          {v.retry && ob && (
            <Button size="sm" variant="ghost" className="h-6 px-2" disabled={retryingId === ob.id} onClick={() => retry(ob.id)} title="Opnieuw versturen">
              {retryingId === ob.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
            </Button>
          )}
          {v.sent && (
            <Button size="sm" variant="link" className="h-6 px-0 text-xs" onClick={() => openCorrection(ride.id)}>Correctie versturen</Button>
          )}
        </div>
        {v.detail && <div className="text-xs text-muted-foreground max-w-[320px] break-words">{v.detail}</div>}
        {corr.length > 0 && (
          <div className="text-xs text-muted-foreground">
            Correcties: {corr.map((c) => `${fmt(c.created_at)} (${c.outcome ?? "—"})`).join(", ")}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card ref={panelRef}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-lg">Chiron registratie (Vlaamse overheid)</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Status uit de wachtrij. Ritten van de laatste 7 dagen plus alle nog niet verstuurde berichten.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </CardHeader>
      <CardContent>
        {deepLinkError && (
          <div className="mb-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
            <div className="flex items-start gap-2">
              <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-destructive">Retry-link uit e-mail kon niet worden uitgevoerd</div>
                <div className="text-muted-foreground mt-1">{deepLinkError.reason}</div>
                {(deepLinkError.ride_id || deepLinkError.event_type) && (
                  <div className="text-xs text-muted-foreground mt-2 font-mono">
                    {deepLinkError.ride_id && <>ride_id: {deepLinkError.ride_id}<br /></>}
                    {deepLinkError.event_type && <>event_type: {deepLinkError.event_type}</>}
                  </div>
                )}
              </div>
              <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setDeepLinkError(null)}>Sluiten</Button>
            </div>
          </div>
        )}
        {loading ? (
          <div className="text-sm text-muted-foreground py-4">Laden…</div>
        ) : rides.length === 0 ? (
          <div className="text-sm text-muted-foreground py-4">Geen recente ritten of openstaande berichten.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Rit</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Vertrek</th>
                  <th className="py-2 pr-3 font-medium">Aankomst</th>
                </tr>
              </thead>
              <tbody>
                {rides.map((r) => {
                  const hl = highlightedKey === `${r.id}:vertrek` || highlightedKey === `${r.id}:aankomst`;
                  return (
                    <tr key={r.id} className={`border-b last:border-0 align-top transition-colors ${hl ? "bg-primary/5 ring-2 ring-primary/40" : ""}`}>
                      <td className="py-2 pr-3">
                        <div className="font-medium truncate max-w-[280px]">{r.pickup_location} → {r.dropoff_location}</div>
                        <div className="text-xs text-muted-foreground">{fmt(r.pickup_time, "dd/MM/yyyy HH:mm")}{r.driverName ? ` · ${r.driverName}` : ""}</div>
                        {isOldAppRide(r) && (
                          <Badge variant="outline" className="mt-1 text-xs border-destructive text-destructive">
                            Oude app{r.driverName ? ` · ${r.driverName}` : ""}
                          </Badge>
                        )}
                      </td>
                      <td className="py-2 pr-3"><Badge variant="outline" className="text-xs">{r.status}</Badge></td>
                      <td className="py-2 pr-3">{renderStatus(r, "vertrek", true)}</td>
                      <td className="py-2 pr-3">{renderStatus(r, "aankomst", r.status === "completed")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
