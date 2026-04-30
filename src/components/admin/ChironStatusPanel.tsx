import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, MinusCircle, RefreshCw, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type ChironLog = {
  id: string;
  ride_id: string;
  event_type: "vertrek" | "aankomst";
  success: boolean;
  http_status: number | null;
  error_message: string | null;
  created_at: string;
};

type RideRow = {
  id: string;
  status: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  vertrek?: ChironLog;
  aankomst?: ChironLog;
};

export function ChironStatusPanel() {
  const [rides, setRides] = useState<RideRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const [highlightedKey, setHighlightedKey] = useState<string | null>(null);
  const [deepLinkError, setDeepLinkError] = useState<{
    ride_id?: string;
    event_type?: string;
    reason: string;
  } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const panelRef = useRef<HTMLDivElement>(null);
  const autoRetryDoneRef = useRef(false);

  const load = async () => {
    setLoading(true);
    // Recent in_progress + completed rides (last 7 days)
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: ridesData, error } = await supabase
      .from("rides")
      .select("id, status, pickup_location, dropoff_location, pickup_time")
      .in("status", ["in_progress", "completed"])
      .gte("pickup_time", since)
      .order("pickup_time", { ascending: false })
      .limit(50);

    if (error) {
      toast.error("Kon ritten niet laden");
      setLoading(false);
      return;
    }

    const ids = (ridesData || []).map((r) => r.id);
    let logs: ChironLog[] = [];
    if (ids.length) {
      const { data: logsData } = await supabase
        .from("chiron_logs")
        .select("id, ride_id, event_type, success, http_status, error_message, created_at")
        .in("ride_id", ids)
        .order("created_at", { ascending: false });
      logs = (logsData || []) as ChironLog[];
    }

    // Map latest log per (ride, event)
    const latest: Record<string, ChironLog> = {};
    for (const l of logs) {
      const key = `${l.ride_id}:${l.event_type}`;
      if (!latest[key]) latest[key] = l;
    }

    const merged: RideRow[] = (ridesData || []).map((r) => ({
      ...r,
      vertrek: latest[`${r.id}:vertrek`],
      aankomst: latest[`${r.id}:aankomst`],
    }));

    setRides(merged);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  // Auto-retry triggered from email deeplink: ?chiron_retry=<ride_id>&chiron_event=<vertrek|aankomst>
  useEffect(() => {
    if (loading || autoRetryDoneRef.current) return;
    const ride_id = searchParams.get("chiron_retry");
    const event_type = searchParams.get("chiron_event");

    // No deeplink at all → niets te doen
    if (!ride_id && !event_type) return;

    autoRetryDoneRef.current = true;

    // Altijd params clearen om re-trigger op refresh te voorkomen
    const next = new URLSearchParams(searchParams);
    next.delete("chiron_retry");
    next.delete("chiron_event");
    setSearchParams(next, { replace: true });

    // Validatie: beide params verplicht
    if (!ride_id || !event_type) {
      const reason = !ride_id
        ? "Rit-ID ontbreekt in de e-maillink (chiron_retry)."
        : "Event-type ontbreekt in de e-maillink (chiron_event).";
      toast.error("Ongeldige retry-link", { description: reason });
      setDeepLinkError({ ride_id: ride_id ?? undefined, event_type: event_type ?? undefined, reason });
      return;
    }

    // Validatie: event_type whitelist
    if (event_type !== "vertrek" && event_type !== "aankomst") {
      const reason = `Onbekend event-type "${event_type}". Verwacht: vertrek of aankomst.`;
      toast.error("Ongeldige retry-link", { description: reason });
      setDeepLinkError({ ride_id, event_type, reason });
      return;
    }

    // Validatie: UUID-achtig formaat
    const uuidLike = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidLike.test(ride_id)) {
      toast.error("Ongeldige retry-link", { description: "Rit-ID heeft een ongeldig formaat." });
      setDeepLinkError({ ride_id, event_type, reason: "Rit-ID heeft een ongeldig formaat." });
      return;
    }

    // Validatie: rit moet zichtbaar zijn in huidige lijst (laatste 7 dagen)
    const ride = rides.find((r) => r.id === ride_id);
    if (!ride) {
      const reason = "Rit niet gevonden in de laatste 7 dagen. Mogelijk te oud, geannuleerd of verkeerd ID.";
      toast.error("Rit niet gevonden", { description: `ID ${ride_id.slice(0, 8)}… — ${reason}` });
      setDeepLinkError({ ride_id, event_type, reason });
      return;
    }

    // Validatie: aankomst alleen relevant bij completed rit
    if (event_type === "aankomst" && ride.status !== "completed") {
      const reason = `Aankomst-retry vereist status 'completed', maar deze rit heeft status '${ride.status}'.`;
      toast.warning("Retry niet uitgevoerd", { description: reason });
      setDeepLinkError({ ride_id, event_type, reason });
      return;
    }

    // Alles ok → trigger retry
    setDeepLinkError(null);
    const key = `${ride_id}:${event_type}`;
    setHighlightedKey(key);
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    toast.info(`Automatische retry vanuit e-mail gestart voor ${event_type}…`);
    retry(ride_id, event_type as "vertrek" | "aankomst");

    const t = setTimeout(() => setHighlightedKey(null), 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const retry = async (ride_id: string, event_type: "vertrek" | "aankomst") => {
    const key = `${ride_id}:${event_type}`;
    setRetryingKey(key);
    try {
      const { data, error } = await supabase.functions.invoke("send-chiron-ride", {
        body: { ride_id, event_type },
      });
      if (error) throw error;
      const success = (data as { success?: boolean })?.success;
      toast[success ? "success" : "error"](
        success ? `Chiron ${event_type} verstuurd` : `Chiron ${event_type} gefaald`
      );
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Onbekende fout");
    } finally {
      setRetryingKey(null);
    }
  };

  const renderStatus = (
    ride: RideRow,
    event: "vertrek" | "aankomst",
    expected: boolean
  ) => {
    const log = event === "vertrek" ? ride.vertrek : ride.aankomst;
    const key = `${ride.id}:${event}`;
    const isRetrying = retryingKey === key;

    if (!expected) {
      return (
        <div className="flex items-center gap-1 text-muted-foreground text-xs">
          <MinusCircle className="h-3.5 w-3.5" />
          <span>n.v.t.</span>
        </div>
      );
    }

    if (!log) {
      return (
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            Nog niet
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2"
            disabled={isRetrying}
            onClick={() => retry(ride.id, event)}
          >
            {isRetrying ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
          </Button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2">
        {log.success ? (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100 text-xs">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            OK
          </Badge>
        ) : (
          <Badge
            variant="destructive"
            className="text-xs cursor-help"
            title={log.error_message || `HTTP ${log.http_status}`}
          >
            <XCircle className="h-3 w-3 mr-1" />
            Fout
          </Badge>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="h-6 px-2"
          disabled={isRetrying}
          onClick={() => retry(ride.id, event)}
          title={log.success ? "Opnieuw versturen" : log.error_message || "Opnieuw proberen"}
        >
          {isRetrying ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
        </Button>
      </div>
    );
  };

  return (
    <Card ref={panelRef}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-lg">Chiron registratie (Vlaamse overheid)</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Verplichte realtime registratie van vertrek- en aankomstberichten. Laatste 7 dagen.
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
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={() => setDeepLinkError(null)}
              >
                Sluiten
              </Button>
            </div>
          </div>
        )}
        {loading ? (
          <div className="text-sm text-muted-foreground py-4">Laden…</div>
        ) : rides.length === 0 ? (
          <div className="text-sm text-muted-foreground py-4">
            Geen recente gestarte of voltooide ritten.
          </div>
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
                  const isHighlighted =
                    highlightedKey === `${r.id}:vertrek` ||
                    highlightedKey === `${r.id}:aankomst`;
                  return (
                  <tr
                    key={r.id}
                    className={`border-b last:border-0 transition-colors ${
                      isHighlighted ? "bg-primary/5 ring-2 ring-primary/40" : ""
                    }`}
                  >
                    <td className="py-2 pr-3">
                      <div className="font-medium truncate max-w-[280px]">
                        {r.pickup_location} → {r.dropoff_location}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(r.pickup_time).toLocaleString("nl-BE")}
                      </div>
                    </td>
                    <td className="py-2 pr-3">
                      <Badge variant="outline" className="text-xs">
                        {r.status}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3">
                      {renderStatus(r, "vertrek", true)}
                    </td>
                    <td className="py-2 pr-3">
                      {renderStatus(r, "aankomst", r.status === "completed")}
                    </td>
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
