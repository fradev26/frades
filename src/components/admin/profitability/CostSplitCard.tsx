import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Pencil, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCostSplitPeriods, type SplitPeriod } from "@/hooks/useProfitability";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import type { ProfDriver } from "@/lib/profitability";

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const fmt = (d: string) => { const [y, m] = d.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };

type Draft = { start: string; end: string; ids: string[]; carBase: string };
const NOBODY = "none";
const EMPTY: Draft = { start: "", end: "", ids: [], carBase: NOBODY };

const PeriodForm = ({ draft, setDraft, drivers, onSave, onCancel, busy }: {
  draft: Draft; setDraft: (d: Draft) => void; drivers: ProfDriver[]; onSave: () => void; onCancel?: () => void; busy: boolean;
}) => (
  <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span>Van</span>
      <Input type="month" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} className="w-[170px]" />
      <span>t.e.m.</span>
      <Input type="month" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} className="w-[170px]" />
      <span className="text-muted-foreground">(leeg = lopend)</span>
    </div>
    <div className="flex flex-wrap gap-4">
      {drivers.map((d) => (
        <label key={d.id} className="flex items-center gap-2 text-sm">
          <Checkbox checked={draft.ids.includes(d.id)}
            onCheckedChange={(v) => setDraft({ ...draft, ids: v === true ? [...draft.ids, d.id] : draft.ids.filter((x) => x !== d.id) })} />
          {d.name}
        </label>
      ))}
    </div>
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span>Betaalt onvermijdelijke wagenkosten altijd mee</span>
      <Select value={draft.ids.includes(draft.carBase) ? draft.carBase : NOBODY} onValueChange={(v) => setDraft({ ...draft, carBase: v })}>
        <SelectTrigger className="w-[190px]" aria-label="Betaalt onvermijdelijke wagenkosten altijd mee"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NOBODY}>Niemand</SelectItem>
          {drivers.filter((d) => draft.ids.includes(d.id)).map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <div className="flex gap-1">
      <Button size="sm" onClick={onSave} disabled={busy || !draft.start || draft.ids.length === 0}>
        {onCancel ? <><Check className="h-4 w-4 mr-1" />Opslaan</> : <><Plus className="h-4 w-4 mr-1" />Periode toevoegen</>}
      </Button>
      {onCancel && <Button size="sm" variant="ghost" onClick={onCancel}><X className="h-4 w-4" /></Button>}
    </div>
  </div>
);

export function CostSplitCard({ drivers }: { drivers: ProfDriver[] }) {
  const qc = useQueryClient();
  const { data: periods = [] } = useCostSplitPeriods();
  // A new period takes over who always pays along, until something else is chosen.
  const lastBase = periods[periods.length - 1]?.car_base_driver_id ?? NOBODY;
  const [ownDraft, setDraft] = useState<Draft | null>(null);
  const draft = ownDraft ?? { ...EMPTY, carBase: lastBase };
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  useUpdateBlocker("cost-split-form", !!draft.start || !!editId);

  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) { toast.error("Opslaan mislukt", { description: error.message }); return false; }
    qc.invalidateQueries({ queryKey: ["cost-split-periods"] });
    qc.invalidateQueries({ queryKey: ["profitability"] });
    return true;
  };
  const row = (d: Draft) => ({ start_month: `${d.start}-01`, end_month: d.end ? `${d.end}-01` : null, driver_ids: d.ids, car_base_driver_id: d.ids.includes(d.carBase) ? d.carBase : null });
  const add = async () => { if (await run(() => supabase.from("cost_split_periods").insert(row(draft)))) setDraft(null); };
  const save = async () => { if (editId && await run(() => supabase.from("cost_split_periods").update(row(editDraft)).eq("id", editId))) setEditId(null); };
  const remove = (p: SplitPeriod) => { if (confirm(`Periode vanaf ${fmt(p.start_month)} verwijderen?`)) void run(() => supabase.from("cost_split_periods").delete().eq("id", p.id)); };
  const name = (id: string) => drivers.find((d) => d.id === id)?.name;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Verdeelsleutel kosten</CardTitle>
        <p className="text-sm text-muted-foreground">In elke periode worden de maandkosten gelijk verdeeld over de aangevinkte chauffeurs. Wagenkosten betaalt wie die maand gereden heeft, volgens werkuren; wie altijd meebetaalt, draagt de onvermijdelijke wagenkosten ook zonder ritten. Maanden zonder periode worden over alle chauffeurs verdeeld.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {periods.map((p) => (
          <div key={p.id} className="rounded-lg border border-border p-3">
            {editId === p.id ? (
              <PeriodForm draft={editDraft} setDraft={setEditDraft} drivers={drivers} onSave={save} onCancel={() => setEditId(null)} busy={busy} />
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">
                    <span className="capitalize">{fmt(p.start_month)}</span> – {p.end_month ? fmt(p.end_month) : "lopend"}
                    <span className="text-muted-foreground font-normal"> · gedeeld door {p.driver_ids.filter(name).length}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">{p.driver_ids.map(name).filter(Boolean).join(", ") || "geen chauffeurs"}</p>
                  {p.car_base_driver_id && name(p.car_base_driver_id) && <p className="text-sm text-muted-foreground">Onvermijdelijke wagenkosten: {name(p.car_base_driver_id)} betaalt altijd mee</p>}
                </div>
                <div className="flex">
                  <Button size="icon" variant="ghost" aria-label="Periode bewerken" onClick={() => { setEditId(p.id); setEditDraft({ start: p.start_month.slice(0, 7), end: p.end_month?.slice(0, 7) ?? "", ids: p.driver_ids, carBase: p.car_base_driver_id ?? NOBODY }); }}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Periode verwijderen" onClick={() => remove(p)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            )}
          </div>
        ))}
        {periods.length === 0 && <p className="text-sm text-muted-foreground">Geen periodes: kosten worden over alle chauffeurs verdeeld.</p>}
        <div className="rounded-lg border border-dashed border-border p-3">
          <PeriodForm draft={draft} setDraft={setDraft} drivers={drivers} onSave={add} busy={busy} />
        </div>
      </CardContent>
    </Card>
  );
}
