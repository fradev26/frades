import { useMemo, useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDriverBalance } from "@/hooks/useDriverBalance";
import { toApexLines, useApexRevenue } from "@/hooks/useApexRevenue";
import { apexByDriver } from "@/lib/companyOverview";
import { useFirstDataMonth, useProfitability } from "@/hooks/useProfitability";
import { BalanceMotivation, eurB } from "@/components/balance/BalanceMotivation";
import { cumulativeResult, DEFAULT_REFERENCE, isQuarterEnd, quarterEndOptions, reconcile, staleStart } from "@/lib/driverBalance";
import { staleMessage } from "@/lib/staleStartMessage";
import { getOperationalDateString, OPERATIONAL_TZ } from "@/lib/operationalTime";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import { computeRange, type ProfDriver } from "@/lib/profitability";

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const parseAmt = (s: string) => { const n = Number(s.replace(/\s/g, "").replace(",", ".")); return isFinite(n) && s.trim() ? Math.round(n * 100) / 100 : null; };

export function BalanceCard({ drivers }: { drivers: ProfDriver[] }) {
  const qc = useQueryClient();
  const [driverId, setDriverId] = useState<string | null>(null);
  const id = driverId ?? drivers[0]?.id ?? null;
  const { data, isLoading } = useDriverBalance(id);
  const today = getOperationalDateString();
  // Zelfde bereik als "Totaal" op de pagina: eerste maand met data t.e.m. de lopende maand.
  const { data: firstMonth } = useFirstDataMonth();
  const now = new Date();
  const fm = firstMonth ? { y: +firstMonth.slice(0, 4), m: +firstMonth.slice(5, 7) - 1 } : { y: 2025, m: 0 };
  const { data: apexRows } = useApexRevenue();
  const { data: tot } = useProfitability(fm.y, fm.m, now.getFullYear(), now.getMonth());
  const monthOpts = Array.from({ length: 24 }, (_, i) => { const d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1 - i, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`; });
  const [fixMonth, setFixMonth] = useState(monthOpts[1]);
  const [moveType, setMoveType] = useState<"correctie" | "terugbetaling">("terugbetaling");
  const [moveAmt, setMoveAmt] = useState("");
  const [moveNote, setMoveNote] = useState("");
  const [revokeReason, setRevokeReason] = useState("");
  const [exitDate, setExitDate] = useState<string | null>(null);
  const [refStart, setRefStart] = useState<string | null>(null);
  const [refEnd, setRefEnd] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useUpdateBlocker("balance-form", !!moveAmt || !!moveNote || !!revokeReason);

  const refresh = () => { qc.invalidateQueries({ queryKey: ["driver-balance"] }); qc.invalidateQueries({ queryKey: ["my-balance"] }); };
  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    setBusy(true); const { error } = await fn(); setBusy(false);
    if (error) { toast.error(error.message); return false; }
    toast.success(ok); refresh(); return true;
  };
  const start = data?.entries.find((e) => e.type === "startsaldo" && !e.revoked_at);
  const s = data?.settings;
  const settingsVal = { exit: exitDate ?? s?.exit_date ?? "", rs: refStart ?? s?.reference_start ?? DEFAULT_REFERENCE.reference_start, re: refEnd ?? s?.reference_end ?? DEFAULT_REFERENCE.reference_end };
  const exitOptions = quarterEndOptions(formatInTimeZone(new Date(), OPERATIONAL_TZ, "yyyy-MM-dd"));
  const exitInOptions = exitOptions.some((option) => option.date === settingsVal.exit);
  const ml = (k: string) => `${MONTHS[+k.slice(5) - 1]} ${k.slice(0, 4)}`;

  const fix = () => {
    if (!data || !id) return;
    const amount = Math.round(cumulativeResult(data, fixMonth) * 100) / 100;
    if (!confirm(`Saldo vastzetten per ${ml(fixMonth)} op ${eurB(amount, 2)}?`)) return;
    void run(() => supabase.from("driver_balance_entries").insert({ driver_id: id, month: `${fixMonth}-01`, type: "startsaldo", amount, note: `Vastgezet per ${ml(fixMonth)}` }), "Saldo vastgezet");
  };
  const stale = data ? staleStart(data) : null;
  const totalResult = useMemo(() => {
    if (!tot || !apexRows || !id) return null;
    return computeRange(tot.monthKeys, tot.drivers, tot.rides, tot.receipts, tot.costs, tot.splits, [...tot.external, ...apexByDriver(toApexLines(apexRows))]).results.find((r) => r.id === id)?.result ?? null;
  }, [tot, apexRows, id]);
  const rec = data && totalResult != null ? reconcile(totalResult, data, today.slice(0, 7)) : null;
  const recalc = async () => {
    if (!start || !stale || !id) return;
    setBusy(true);
    const r1 = await supabase.from("driver_balance_entries").update({ revoked_at: new Date().toISOString(), revoke_reason: `Automatisch herberekend: kosten of omzet t.e.m. ${ml(stale.month)} gewijzigd (was ${eurB(stale.fixed, 2)}, nu ${eurB(stale.current, 2)})` }).eq("id", start.id);
    if (r1.error) { setBusy(false); toast.error(r1.error.message); return; }
    setBusy(false);
    await run(() => supabase.from("driver_balance_entries").insert({ driver_id: id, month: `${stale.month}-01`, type: "startsaldo", amount: stale.current, note: `Vastgezet per ${ml(stale.month)} (herberekend)` }), "Startsaldo herberekend");
  };
  const revoke = async () => {
    if (!start || !revokeReason.trim()) return;
    if (await run(() => supabase.from("driver_balance_entries").update({ revoked_at: new Date().toISOString(), revoke_reason: revokeReason.trim() }).eq("id", start.id), "Startsaldo ingetrokken")) setRevokeReason("");
  };
  const addMove = async () => {
    const amount = parseAmt(moveAmt); if (amount === null || !id) return;
    if (await run(() => supabase.from("driver_balance_entries").insert({ driver_id: id, month: `${today.slice(0, 7)}-01`, type: moveType, amount, note: moveNote.trim() || null }), "Beweging toegevoegd")) { setMoveAmt(""); setMoveNote(""); }
  };
  const saveSettings = async () => {
    if (!id) return;
    if (!isQuarterEnd(settingsVal.exit || null)) {
      toast.error("Uitstapdatum moet de laatste dag van een kwartaal zijn");
      return;
    }
    if (await run(() => supabase.from("driver_balance_settings").upsert({ driver_id: id, exit_date: settingsVal.exit || null, reference_start: settingsVal.rs, reference_end: settingsVal.re, updated_at: new Date().toISOString() }), "Instellingen bewaard")) { setExitDate(null); setRefStart(null); setRefEnd(null); }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
        <div>
          <CardTitle className="text-lg">Openstaand saldo</CardTitle>
          <p className="text-sm text-muted-foreground">Per chauffeur, vergeleken met zichzelf · excl. BTW</p>
        </div>
        <Select value={id ?? undefined} onValueChange={(v) => { setDriverId(v); setExitDate(null); setRefStart(null); setRefEnd(null); }}>
          <SelectTrigger className="w-[220px]"><SelectValue placeholder="Chauffeur" /></SelectTrigger>
          <SelectContent>{drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading || !data ? <p className="text-sm text-muted-foreground">Laden…</p> : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BalanceMotivation data={data} currentAccount={{ perspective: "admin" }} />
            <div className="space-y-4 text-sm">
              {!start ? (
                <div className="rounded-lg border border-border p-4 space-y-2">
                  <p className="font-medium">Saldo vastzetten</p>
                  <div className="flex gap-2 flex-wrap items-center">
                    <Select value={fixMonth} onValueChange={setFixMonth}>
                      <SelectTrigger className="w-[180px] capitalize"><SelectValue /></SelectTrigger>
                      <SelectContent>{monthOpts.map((k) => <SelectItem key={k} value={k} className="capitalize">{ml(k)}</SelectItem>)}</SelectContent>
                    </Select>
                    <span className="tabular-nums">{eurB(cumulativeResult(data, fixMonth), 2)}</span>
                    <Button size="sm" onClick={fix} disabled={busy}>Saldo vastzetten per {ml(fixMonth)}</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Cumulatief resultaat t.e.m. die maand wordt het startsaldo.</p>
                </div>
              ) : (
                <div className="rounded-lg border border-border p-4 space-y-2">
                  {stale && (
                    <div role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 space-y-2">
                      <p className="font-medium">{staleMessage(stale)}</p>
                      <Button size="sm" onClick={recalc} disabled={busy}>Herberekenen</Button>
                    </div>
                  )}
                  {rec && (
                    <div className="rounded-md border border-border bg-muted/40 p-3 space-y-1">
                      <p className="font-medium tabular-nums">Resultaat Totaal {eurB(rec.total, 2)} · Openstaand saldo {eurB(rec.balance, 2)}</p>
                      {Math.abs(rec.diff) >= 0.01 && (
                        <ul className="text-xs text-muted-foreground tabular-nums space-y-0.5">
                          {Math.abs(rec.stale) >= 0.01 && <li>Verouderd startsaldo: {eurB(rec.stale, 2)}</li>}
                          {Math.abs(rec.moves) >= 0.01 && <li>Correcties/terugbetalingen: {eurB(rec.moves, 2)}</li>}
                          {Math.abs(rec.unexplained) >= 0.01 && <li className="text-destructive">Onverklaard verschil {eurB(rec.unexplained, 2)}</li>}
                        </ul>
                      )}
                    </div>
                  )}
                  <p className="font-medium">Startsaldo {eurB(start.amount, 2)} per {ml(start.month)}</p>
                  <p className="text-xs text-muted-foreground">Vastgezet op {new Date(start.created_at).toLocaleString("nl-BE")}{start.created_by_name ? ` door ${start.created_by_name}` : ""}</p>
                  <div className="flex gap-2">
                    <Input placeholder="Reden (verplicht) om in te trekken" value={revokeReason} onChange={(e) => setRevokeReason(e.target.value)} />
                    <Button size="sm" variant="outline" onClick={revoke} disabled={busy || !revokeReason.trim()}>Ongedaan maken</Button>
                  </div>
                </div>
              )}
              <div className="rounded-lg border border-border p-4 space-y-2">
                <p className="font-medium">Correctie of terugbetaling</p>
                <div className="grid grid-cols-1 sm:grid-cols-[150px_120px_1fr_auto] gap-2">
                  <Select value={moveType} onValueChange={(v) => setMoveType(v as typeof moveType)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="terugbetaling">Terugbetaling</SelectItem><SelectItem value="correctie">Correctie</SelectItem></SelectContent>
                  </Select>
                  <Input inputMode="decimal" placeholder="€" value={moveAmt} onChange={(e) => setMoveAmt(e.target.value)} />
                  <Input placeholder="Notitie" value={moveNote} onChange={(e) => setMoveNote(e.target.value)} />
                  <Button size="sm" onClick={addMove} disabled={busy || parseAmt(moveAmt) === null}>Toevoegen</Button>
                </div>
                <p className="text-xs text-muted-foreground">Positief bedrag verkleint de schuld; een correctie mag negatief zijn.</p>
              </div>
              <div className="rounded-lg border border-border p-4 space-y-2">
                <p className="font-medium">Instellingen</p>
                <label id="balance-exit-label" className="block text-xs text-muted-foreground">Uitstapdatum</label>
                <Select value={settingsVal.exit && exitInOptions ? settingsVal.exit : settingsVal.exit ? undefined : "none"} onValueChange={(value) => setExitDate(value === "none" ? "" : value)}>
                  <SelectTrigger aria-labelledby="balance-exit-label"><SelectValue placeholder="Kies een kwartaaleinde" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Geen uitstapdatum</SelectItem>
                    {exitOptions.map((option) => <SelectItem key={option.date} value={option.date}>{option.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Uitstap altijd op een kwartaaleinde, om sociale bijdragen voor een extra kwartaal te vermijden.</p>
                {settingsVal.exit && !exitInOptions && <p className="text-xs text-muted-foreground">Huidige uitstapdatum: {settingsVal.exit.slice(8)}/{settingsVal.exit.slice(5, 7)}/{settingsVal.exit.slice(0, 4)}. Kies een kwartaaleinde of geen uitstapdatum.</p>}
                <label className="block text-xs text-muted-foreground">Referentieperiode (eigen gemiddelde)</label>
                <div className="flex gap-2"><Input type="date" value={settingsVal.rs} onChange={(e) => setRefStart(e.target.value)} /><Input type="date" value={settingsVal.re} onChange={(e) => setRefEnd(e.target.value)} /></div>
                <Button size="sm" onClick={saveSettings} disabled={busy}>Bewaren</Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
