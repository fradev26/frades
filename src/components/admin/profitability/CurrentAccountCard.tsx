import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDriverBalance } from "@/hooks/useDriverBalance";
import { eurB } from "@/components/balance/BalanceMotivation";
import { CA_TYPE_LABEL, computeCurrentAccount, currentAccountText, type CurrentAccountType } from "@/lib/currentAccount";
import { getOperationalDateString } from "@/lib/operationalTime";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import type { ProfDriver } from "@/lib/profitability";
import { cn } from "@/lib/utils";

const parseAmt = (s: string) => { const n = Number(s.replace(/\s/g, "").replace(",", ".")); return isFinite(n) && s.trim() ? Math.round(n * 100) / 100 : null; };
const SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const dateNl = (s: string) => { const [y, m, d] = s.split("-"); return `${Number(d)} ${SHORT[Number(m) - 1]} ${y}`; };

/** Rekening courant: lopend rekeningetje FRADES ↔ chauffeur, los van het openstaand saldo. */
export function CurrentAccountCard({ drivers }: { drivers: ProfDriver[] }) {
  const qc = useQueryClient();
  const [driverId, setDriverId] = useState<string | null>(null);
  const id = driverId ?? drivers[0]?.id ?? null;
  const { data, isLoading } = useDriverBalance(id);
  const today = getOperationalDateString();
  const [caDate, setCaDate] = useState(today);
  const [caType, setCaType] = useState<CurrentAccountType>("voorschot");
  const [caAmt, setCaAmt] = useState("");
  const [caNote, setCaNote] = useState("");
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [busy, setBusy] = useState(false);
  useUpdateBlocker("current-account-form", !!caAmt || !!caNote || !!revokeReason);

  const ca = computeCurrentAccount(data?.current_account);
  const name = data?.name ?? drivers.find((d) => d.id === id)?.name ?? "Chauffeur";
  const hasBeginstand = ca.entries.some((e) => e.type === "beginstand" && !e.revoked_at);

  const refresh = () => { qc.invalidateQueries({ queryKey: ["driver-balance"] }); qc.invalidateQueries({ queryKey: ["my-balance"] }); };
  const add = async () => {
    const amount = parseAmt(caAmt);
    if (amount === null || !id) return;
    setBusy(true);
    const { error } = await supabase.from("driver_current_account_entries").insert({ driver_id: id, entry_date: caDate, type: caType, amount, note: caNote.trim() || null });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Beweging toegevoegd"); setCaAmt(""); setCaNote(""); refresh();
  };
  const revoke = async () => {
    if (!revokeId || !revokeReason.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("driver_current_account_entries").update({ revoked_at: new Date().toISOString(), revoke_reason: revokeReason.trim() }).eq("id", revokeId);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Beweging ingetrokken"); setRevokeId(null); setRevokeReason(""); refresh();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
        <div>
          <CardTitle className="text-lg">Rekening courant</CardTitle>
          <p className="text-sm text-muted-foreground">Voorschotten, opnames en stortingen · los van het openstaand saldo</p>
        </div>
        <Select value={id ?? undefined} onValueChange={(v) => { setDriverId(v); setRevokeId(null); setRevokeReason(""); }}>
          <SelectTrigger className="w-[220px]"><SelectValue placeholder="Chauffeur" /></SelectTrigger>
          <SelectContent>{drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading || !data ? <p className="text-sm text-muted-foreground">Laden…</p> : (
          <>
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs text-muted-foreground">Openstaand</p>
              <p className={cn("text-xl font-semibold", ca.balance === 0 && "text-muted-foreground")}>
                {ca.hasEntries ? currentAccountText(ca.balance, name, "admin") : "Nog geen bewegingen"}
              </p>
            </div>

            <div className="rounded-lg border border-border p-4 space-y-2">
              <p className="font-medium text-sm">Beweging toevoegen</p>
              <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr_110px_1fr_auto] gap-2">
                <Input type="date" value={caDate} onChange={(e) => setCaDate(e.target.value)} />
                <Select value={caType} onValueChange={(v) => setCaType(v as CurrentAccountType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(CA_TYPE_LABEL) as CurrentAccountType[])
                      .filter((t) => t !== "beginstand" || !hasBeginstand)
                      .map((t) => <SelectItem key={t} value={t}>{CA_TYPE_LABEL[t]}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input inputMode="decimal" placeholder="€" value={caAmt} onChange={(e) => setCaAmt(e.target.value)} />
                <Input placeholder="Notitie" value={caNote} onChange={(e) => setCaNote(e.target.value)} />
                <Button size="sm" onClick={add} disabled={busy || parseAmt(caAmt) === null}>Toevoegen</Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Bedrag altijd positief ingeven; het teken volgt uit het type. Beginstand mag negatief en is max. één actieve per chauffeur.
              </p>
            </div>

            {ca.hasEntries && (
              <div className="rounded-lg border border-border p-4 space-y-2">
                <p className="font-medium text-sm">Bewegingen</p>
                {ca.entries.map((e) => (
                  <div key={e.id} className="space-y-1">
                    <div className={cn("text-sm flex justify-between gap-2 items-center", e.revoked_at && "text-muted-foreground line-through")}>
                      <span>{dateNl(e.date)} · {CA_TYPE_LABEL[e.type]}{e.note ? ` · ${e.note}` : ""}</span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="tabular-nums">{eurB(e.amount, 2)}</span>
                        {!e.revoked_at && (
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs no-underline" onClick={() => { setRevokeId(revokeId === e.id ? null : e.id); setRevokeReason(""); }}>
                            Intrekken
                          </Button>
                        )}
                      </span>
                    </div>
                    {e.revoked_at && <p className="text-xs text-muted-foreground">Ingetrokken: {e.revoke_reason}</p>}
                    {revokeId === e.id && (
                      <div className="flex gap-2">
                        <Input placeholder="Reden (verplicht)" value={revokeReason} onChange={(ev) => setRevokeReason(ev.target.value)} />
                        <Button size="sm" variant="outline" onClick={revoke} disabled={busy || !revokeReason.trim()}>Bevestigen</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
