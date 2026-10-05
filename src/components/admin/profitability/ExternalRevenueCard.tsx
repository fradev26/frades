import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2, Plus, Copy, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMonthlyExternalRevenue, type ExternalLine } from "@/hooks/useProfitability";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import type { ProfDriver } from "@/lib/profitability";
import { eur } from "./MonthlyCostsCard";

export const EXTERNAL_SOURCES = ["Softwareverkoop", "Licenties & abonnementen", "Consultancy", "Overige"];

type Draft = { source: string; description: string; amount: string };
const empty: Draft = { source: EXTERNAL_SOURCES[0], description: "", amount: "" };
const parseAmount = (s: string) => {
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

const LineForm = ({ draft, setDraft, onSave, onCancel, saving }: {
  draft: Draft; setDraft: (d: Draft) => void; onSave: () => void; onCancel?: () => void; saving: boolean;
}) => (
  <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr_130px_auto] gap-2 items-center">
    <Select value={draft.source} onValueChange={(v) => setDraft({ ...draft, source: v })}>
      <SelectTrigger><SelectValue /></SelectTrigger>
      <SelectContent>{EXTERNAL_SOURCES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
    </Select>
    <Input placeholder="Omschrijving (optioneel)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
    <Input inputMode="decimal" placeholder="€ excl. BTW" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
    <div className="flex gap-1">
      <Button size="sm" onClick={onSave} disabled={saving || !draft.amount || parseAmount(draft.amount) === null}>
        {onCancel ? <Check className="h-4 w-4" /> : <><Plus className="h-4 w-4 mr-1" />Toevoegen</>}
      </Button>
      {onCancel && <Button size="sm" variant="ghost" onClick={onCancel}><X className="h-4 w-4" /></Button>}
    </div>
  </div>
);

function DriverBlock({ driver, lines, monthDate, saving, run }: {
  driver: ProfDriver; lines: ExternalLine[]; monthDate: string; saving: boolean;
  run: (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<Draft>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(empty);
  useUpdateBlocker(`external-revenue-${driver.id}`, !!draft.amount || !!draft.description || !!editId);
  const subtotal = lines.reduce((s, l) => s + l.amount, 0);

  const add = async () => {
    const amount = parseAmount(draft.amount); if (amount === null) return;
    if (await run(() => supabase.from("monthly_external_revenue").insert({ month: monthDate, driver_id: driver.id, source: draft.source, description: draft.description.trim() || null, amount }), "Externe omzet toegevoegd")) setDraft(empty);
  };
  const saveEdit = async () => {
    const amount = parseAmount(editDraft.amount); if (amount === null || !editId) return;
    if (await run(() => supabase.from("monthly_external_revenue").update({ source: editDraft.source, description: editDraft.description.trim() || null, amount }).eq("id", editId), "Externe omzet bijgewerkt")) setEditId(null);
  };
  const remove = (l: ExternalLine) => {
    if (!confirm(`"${l.source}" (${eur(l.amount, 2)}) verwijderen?`)) return;
    void run(() => supabase.from("monthly_external_revenue").delete().eq("id", l.id), "Externe omzet verwijderd");
  };

  return (
    <div className="rounded-lg border border-border p-3 space-y-2">
      <div className="flex justify-between font-medium"><span>{driver.name}</span><span className="tabular-nums">{eur(subtotal, 2)}</span></div>
      {lines.map((l) => (
        <div key={l.id}>
          {editId === l.id ? (
            <LineForm draft={editDraft} setDraft={setEditDraft} onSave={saveEdit} onCancel={() => setEditId(null)} saving={saving} />
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm">{l.source}</p>
                {l.description && <p className="text-xs text-muted-foreground truncate">{l.description}</p>}
              </div>
              <span className="text-sm font-semibold tabular-nums">{eur(l.amount, 2)}</span>
              <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Bewerken" onClick={() => { setEditId(l.id); setEditDraft({ source: l.source, description: l.description ?? "", amount: String(l.amount).replace(".", ",") }); }}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Verwijderen" onClick={() => remove(l)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          )}
        </div>
      ))}
      <LineForm draft={draft} setDraft={setDraft} onSave={add} saving={saving} />
    </div>
  );
}

export function ExternalRevenueCard({ drivers, monthDate, prevMonthDate, label }: { drivers: ProfDriver[]; monthDate: string; prevMonthDate: string; label: string }) {
  const qc = useQueryClient();
  const { data: lines = [], isLoading } = useMonthlyExternalRevenue(monthDate);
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
  const copyPrev = async () => {
    const { data, error } = await supabase.from("monthly_external_revenue").select("driver_id, source, description, amount").eq("month", prevMonthDate);
    if (error) { toast.error(error.message); return; }
    if (!data?.length) { toast.info("Vorige maand heeft geen externe omzet om te kopiëren"); return; }
    if (lines.length && !confirm(`Deze maand heeft al ${lines.length} lijn(en). Toch ${data.length} lijn(en) van vorige maand toevoegen?`)) return;
    await run(() => supabase.from("monthly_external_revenue").insert(data.map((d) => ({ ...d, month: monthDate }))), `${data.length} lijn(en) gekopieerd`);
  };
  const total = lines.reduce((s, l) => s + l.amount, 0);

  return (
    <Card id="externe-omzet">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
        <div>
          <CardTitle className="text-lg">Externe omzet deze maand</CardTitle>
          <p className="text-sm text-muted-foreground capitalize">{label} · <span className="normal-case">omzet buiten de taxiritten (bv. softwareverkoop), excl. BTW</span></p>
        </div>
        <Button variant="outline" size="sm" onClick={copyPrev} disabled={saving}><Copy className="h-4 w-4 mr-1" />Kopieer van vorige maand</Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <p className="text-sm text-muted-foreground">Laden…</p> : drivers.map((d) => (
          <DriverBlock key={d.id} driver={d} lines={lines.filter((l) => l.driver_id === d.id)} monthDate={monthDate} saving={saving} run={run} />
        ))}
        <div className="flex justify-between border-t border-border pt-3 font-semibold">
          <span>Totaal externe omzet</span><span className="tabular-nums">{eur(total, 2)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
