import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useExternalRevenue, type ExternalLine } from "@/hooks/useProfitability";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import { externalForMonth, periodMonths, type ProfDriver } from "@/lib/profitability";
import { eur } from "./MonthlyCostsCard";

export const EXTERNAL_SOURCES = ["Softwareverkoop", "Licenties & abonnementen", "Consultancy", "Overige"];
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const fmtMonth = (k: string) => { const [y, m] = k.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };
const nowKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

type Draft = { source: string; description: string; amount: string; start: string; end: string };
const emptyDraft = (): Draft => ({ source: EXTERNAL_SOURCES[0], description: "", amount: "", start: nowKey(), end: nowKey() });
const parseAmount = (s: string) => {
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};
const valid = (d: Draft) => !!d.amount && parseAmount(d.amount) !== null && !!d.start && !!d.end && d.start <= d.end;

const LineForm = ({ draft, setDraft, onSave, onCancel, saving }: {
  draft: Draft; setDraft: (d: Draft) => void; onSave: () => void; onCancel: () => void; saving: boolean;
}) => (
  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr_130px] lg:grid-cols-[180px_1fr_130px_140px_140px_auto] gap-2 items-center">
    <Select value={draft.source} onValueChange={(v) => setDraft({ ...draft, source: v })}>
      <SelectTrigger><SelectValue /></SelectTrigger>
      <SelectContent>{EXTERNAL_SOURCES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
    </Select>
    <Input placeholder="Omschrijving (optioneel)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
    <Input inputMode="decimal" placeholder="Totaal € excl. BTW" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
    <Input type="month" aria-label="Van maand" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
    <Input type="month" aria-label="Tot en met maand" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} />
    <div className="flex gap-1">
      <Button size="sm" aria-label="Opslaan" onClick={onSave} disabled={saving || !valid(draft)}>
        <Check className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="ghost" aria-label="Annuleren" onClick={onCancel}><X className="h-4 w-4" /></Button>
    </div>
  </div>
);

function DriverBlock({ driver, lines, saving, run }: {
  driver: ProfDriver; lines: ExternalLine[]; saving: boolean;
  run: (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => Promise<boolean>;
}) {
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(emptyDraft);
  useUpdateBlocker(`external-revenue-${driver.id}`, !!editId);
  const row = (d: Draft) => ({
    source: d.source, description: d.description.trim() || null, amount: parseAmount(d.amount)!,
    start_month: `${d.start}-01`, end_month: `${d.end}-01`,
  });

  const saveEdit = async () => {
    if (!valid(editDraft) || !editId) return;
    if (await run(() => supabase.from("monthly_external_revenue").update(row(editDraft)).eq("id", editId), "Externe omzet bijgewerkt")) setEditId(null);
  };
  const remove = (l: ExternalLine) => {
    if (!confirm(`"${l.source}" (${eur(l.amount, 2)}) verwijderen?`)) return;
    void run(() => supabase.from("monthly_external_revenue").delete().eq("id", l.id), "Externe omzet verwijderd");
  };

  return (
    <div className="rounded-lg border border-border p-3 space-y-2">
      <p className="font-medium">{driver.name}</p>
      {lines.map((l) => {
        const s = l.start_month.slice(0, 7), e = l.end_month.slice(0, 7), n = periodMonths(s, e);
        return (
          <div key={l.id}>
            {editId === l.id ? (
              <LineForm draft={editDraft} setDraft={setEditDraft} onSave={saveEdit} onCancel={() => setEditId(null)} saving={saving} />
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{l.source}{l.description && <span className="text-muted-foreground"> · {l.description}</span>}</p>
                  <p className="text-xs text-muted-foreground">
                    {s === e ? fmtMonth(s) : `${fmtMonth(s)} – ${fmtMonth(e)}`}
                    {n > 1 && ` · ${n} maanden · ${eur(l.amount / n, 2)} per maand`}
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{eur(l.amount, 2)}</span>
                {l.sync_source ? <span className="text-xs text-muted-foreground">automatisch</span> : <>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Bewerken" onClick={() => { setEditId(l.id); setEditDraft({ source: l.source, description: l.description ?? "", amount: String(l.amount).replace(".", ","), start: s, end: e }); }}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Verwijderen" onClick={() => remove(l)}><Trash2 className="h-4 w-4" /></Button>
                </>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Lines that fall in fromKey..toKey (yyyy-MM). A line over several months counts only for the months inside that period. */
export function ExternalRevenueCard({ drivers, fromKey, toKey, action, status }: { drivers: ProfDriver[]; fromKey: string; toKey: string; action?: ReactNode; status?: ReactNode }) {
  const qc = useQueryClient();
  const { data: allLines = [], isLoading } = useExternalRevenue();
  const [saving, setSaving] = useState(false);

  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    setSaving(true);
    const { error } = await fn();
    setSaving(false);
    if (error) { toast.error(`Opslaan mislukt: ${error.message}`); return false; }
    toast.success(ok);
    qc.invalidateQueries({ queryKey: ["monthly-external-revenue"] });
    qc.invalidateQueries({ queryKey: ["profitability"] });
    qc.invalidateQueries({ queryKey: ["profitability-first-month"] });
    return true;
  };
  const lines = allLines.filter((l) => l.start_month.slice(0, 7) <= toKey && l.end_month.slice(0, 7) >= fromKey);
  const inPeriod = (l: ExternalLine) => {
    const startKey = l.start_month.slice(0, 7), endKey = l.end_month.slice(0, 7);
    const from = startKey > fromKey ? startKey : fromKey, to = endKey < toKey ? endKey : toKey;
    return externalForMonth({ driver_id: l.driver_id, startKey, endKey, amount: l.amount }, from) * periodMonths(from, to);
  };
  const total = lines.reduce((s, l) => s + inPeriod(l), 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Externe omzet van chauffeurs (Apex Tracker)</CardTitle>
          {action}
        </div>
        <p className="text-sm text-muted-foreground">
          Excl. BTW. Een bedrag over meerdere maanden wordt gelijk over die maanden verdeeld. Deze omzet telt mee bij de chauffeur.
        </p>
        {status}
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <p className="text-sm text-muted-foreground">Laden…</p> : drivers.filter((d) => lines.some((l) => l.driver_id === d.id)).map((d) => (
          <DriverBlock key={d.id} driver={d} lines={lines.filter((l) => l.driver_id === d.id)} saving={saving} run={run} />
        ))}
        {!isLoading && lines.length === 0 && <p className="text-sm text-muted-foreground">Geen externe omzet in deze periode.</p>}
        <div className="flex justify-between border-t border-border pt-3 font-semibold">
          <span>Totaal in deze periode</span><span className="tabular-nums">{eur(total, 2)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
