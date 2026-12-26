import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2, Plus, Copy, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMonthlyCosts, useMonthlyCostKm, useVehicleNames, useCostSplitPeriods, type CostLine } from "@/hooks/useProfitability";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import { defaultAllocation, hoursAllocation, kmAllocation, kmFallbackWarning, sharingDriverIds, type CostAllocation, type ProfDriver } from "@/lib/profitability";
import { ActivitySelect, GENERAL, toActivity } from "./ActivitySelect";
import { continuityGaps } from "@/lib/odometer";
import { CostImportDialog } from "./CostImportDialog";

export const COST_CATEGORIES = [
  "Leasing/afbetaling wagen", "Verzekering", "Brandstof/laden", "Onderhoud",
  "Lonen/sociale lasten", "Software & abonnementen", "Boekhouding", "Overige",
];

export const eur = (v: number, digits = 0) =>
  new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);

type Draft = { category: string; description: string; amount: string; driver: string; activity: string };
// The driver field of a draft holds a way of sharing or a driver's id.
const SHARES: Record<CostAllocation, string> = { gelijk: "Gedeeld (gelijk)", wagen: "Vaste wagenkost", km: "Gedeeld naar km", uren: "Gedeeld naar uren" };
const isShare = (d: string): d is CostAllocation => d in SHARES;
const emptyDraft = (monthKey: string): Draft => ({ category: COST_CATEGORIES[0], description: "", amount: "", driver: defaultAllocation(COST_CATEGORIES[0], monthKey), activity: GENERAL });
const toDriverId = (d: string) => (isShare(d) ? null : d);
const toAllocation = (d: string): CostAllocation => (isShare(d) ? d : "gelijk");

const fmtKm = (v: number) => new Intl.NumberFormat("nl-BE", { maximumFractionDigits: 0 }).format(v);

const parseAmount = (s: string) => {
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

const LineForm = ({ draft, setDraft, onSave, onCancel, saving, drivers, monthKey }: {
  draft: Draft; setDraft: (d: Draft) => void; onSave: () => void; onCancel?: () => void; saving: boolean; drivers: ProfDriver[]; monthKey: string;
}) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[190px_170px_170px_1fr_110px_auto] gap-2 items-center">
    <Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v, driver: isShare(draft.driver) ? defaultAllocation(v, monthKey, draft.description) : draft.driver })}>
      <SelectTrigger><SelectValue /></SelectTrigger>
      <SelectContent>{COST_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
    </Select>
    <Select value={draft.driver} onValueChange={(v) => setDraft({ ...draft, driver: v })}>
      <SelectTrigger><SelectValue /></SelectTrigger>
      <SelectContent>
        {Object.entries(SHARES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
        {drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
      </SelectContent>
    </Select>
    <ActivitySelect value={draft.activity} onChange={(activity) => setDraft({ ...draft, activity })} />
    <Input placeholder="Omschrijving (optioneel)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
    <Input inputMode="decimal" placeholder="€ excl. BTW" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
    <div className="flex gap-1">
      <Button size="sm" onClick={onSave} disabled={saving || parseAmount(draft.amount) === null || !draft.amount}>
        {onCancel ? <Check className="h-4 w-4" /> : <><Plus className="h-4 w-4 mr-1" />Toevoegen</>}
      </Button>
      {onCancel && <Button size="sm" variant="ghost" onClick={onCancel}><X className="h-4 w-4" /></Button>}
    </div>
  </div>
);

export function MonthlyCostsCard({ monthDate, prevMonthDate, label, drivers = [] }: { monthDate: string; prevMonthDate: string; label: string; drivers?: ProfDriver[] }) {
  const qc = useQueryClient();
  const { data: lines = [], isLoading } = useMonthlyCosts(monthDate);
  const { data: kmReceipts = [] } = useMonthlyCostKm(monthDate);
  const { data: vehicleNames = {} } = useVehicleNames();
  const monthKey = monthDate.slice(0, 7);
  const receipts = kmReceipts.filter((r) => r.monthKey === monthKey);
  const gaps = continuityGaps(kmReceipts).filter((g) => g.to.date.slice(0, 7) === monthKey);
  const { data: periods = [] } = useCostSplitPeriods();
  const sharing = sharingDriverIds(monthDate.slice(0, 7), drivers, periods.map((p) => ({ startKey: p.start_month.slice(0, 7), endKey: p.end_month?.slice(0, 7) ?? null, driverIds: p.driver_ids })));
  const km = kmAllocation(monthKey, sharing.ids, receipts);
  const hours = hoursAllocation(monthKey, sharing.ids, receipts);
  const driverKm = drivers.map((d) => ({ id: d.id, km: receipts.filter((r) => r.driver_id === d.id).reduce((s, r) => s + Number(r.km ?? 0), 0) }));
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(monthKey));
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(() => emptyDraft(monthKey));
  const [saving, setSaving] = useState(false);
  useUpdateBlocker("monthly-costs-form", !!draft.amount || !!draft.description || !!editId);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["monthly-costs"] });
    qc.invalidateQueries({ queryKey: ["profitability"] });
    qc.invalidateQueries({ queryKey: ["driver-balance"] });
    qc.invalidateQueries({ queryKey: ["my-balance"] });
  };
  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    setSaving(true);
    const { error } = await fn();
    setSaving(false);
    if (error) { toast.error(`Opslaan mislukt: ${error.message}`); return false; }
    toast.success(ok); refresh(); return true;
  };

  const add = async () => {
    const amount = parseAmount(draft.amount); if (amount === null) return;
    if (await run(() => supabase.from("monthly_costs").insert({ month: monthDate, category: draft.category, description: draft.description.trim() || null, amount, driver_id: toDriverId(draft.driver), allocation: toAllocation(draft.driver), activity: toActivity(draft.activity) }), "Kost toegevoegd")) setDraft(emptyDraft(monthKey));
  };
  const saveEdit = async () => {
    const amount = parseAmount(editDraft.amount); if (amount === null || !editId) return;
    if (await run(() => supabase.from("monthly_costs").update({ category: editDraft.category, description: editDraft.description.trim() || null, amount, driver_id: toDriverId(editDraft.driver), allocation: toAllocation(editDraft.driver), activity: toActivity(editDraft.activity) }).eq("id", editId), "Kost bijgewerkt")) setEditId(null);
  };
  const remove = (l: CostLine) => {
    if (!confirm(`"${l.category}" (${eur(l.amount, 2)}) verwijderen?`)) return;
    void run(() => supabase.from("monthly_costs").delete().eq("id", l.id), "Kost verwijderd");
  };
  const setActivity = (l: CostLine, v: string) =>
    void run(() => supabase.from("monthly_costs").update({ activity: toActivity(v) }).eq("id", l.id), "Activiteit bijgewerkt");
  const copyPrev = async () => {
    const { data, error } = await supabase.from("monthly_costs").select("category, description, amount, driver_id, allocation, activity").eq("month", prevMonthDate);
    if (error) { toast.error(error.message); return; }
    if (!data?.length) { toast.info("Vorige maand heeft geen kosten om te kopiëren"); return; }
    if (lines.length && !confirm(`Deze maand heeft al ${lines.length} kostenlijn(en). Toch ${data.length} lijn(en) van vorige maand toevoegen?`)) return;
    await run(() => supabase.from("monthly_costs").insert(data.map((d) => ({ ...d, month: monthDate }))), `${data.length} kostenlijn(en) gekopieerd`);
  };

  const total = lines.reduce((s, l) => s + l.amount, 0);
  const nameOf = (id: string | null) => (id ? drivers.find((d) => d.id === id)?.name ?? "Onbekende chauffeur" : "Gedeeld");
  const subtotals = [
    ...(Object.keys(SHARES) as CostAllocation[]).map((a) => ({ id: a as string, name: SHARES[a], sum: lines.filter((l) => !l.driver_id && l.allocation === a).reduce((s, l) => s + l.amount, 0) })),
    ...drivers.map((d) => ({ id: d.id, name: `Direct · ${d.name}`, sum: lines.filter((l) => l.driver_id === d.id).reduce((s, l) => s + l.amount, 0) })),
  ];

  return (
    <Card id="kosten">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
        <div>
          <CardTitle className="text-lg">Kosten deze maand</CardTitle>
          <p className="text-sm text-muted-foreground"><span className="inline-block first-letter:uppercase">{label}</span> · bedragen excl. BTW · de activiteit verandert niets aan de verdeling of de saldo's</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <CostImportDialog drivers={drivers} />
          <Button variant="outline" size="sm" onClick={copyPrev} disabled={saving}>
            <Copy className="h-4 w-4 mr-1" />Kopieer kosten van vorige maand
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <p className="text-sm text-muted-foreground">Laden…</p> : lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nog geen kosten ingevuld voor deze maand.</p>
        ) : (
          <div className="divide-y divide-border rounded-md border border-border">
            {lines.map((l) => (
              <div key={l.id} className="p-2">
                {editId === l.id ? (
                  <LineForm draft={editDraft} setDraft={setEditDraft} onSave={saveEdit} onCancel={() => setEditId(null)} saving={saving} drivers={drivers} monthKey={monthKey} />
                ) : (
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <div className="basis-full sm:basis-0 flex-1 min-w-0">
                      <p className="text-sm font-medium">{l.category} <span className="text-xs font-normal text-muted-foreground">· {l.driver_id ? nameOf(l.driver_id) : SHARES[l.allocation]}</span></p>
                      {l.description && <p className="text-xs text-muted-foreground truncate">{l.description}</p>}
                    </div>
                    <ActivitySelect value={l.activity ?? GENERAL} onChange={(v) => setActivity(l, v)} disabled={saving} className="h-8 w-[112px] sm:w-[170px] mr-auto sm:mr-0" />
                    <span className="text-sm font-semibold tabular-nums">{eur(l.amount, 2)}</span>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setEditId(l.id); setEditDraft({ category: l.category, description: l.description ?? "", amount: String(l.amount).replace(".", ","), driver: l.driver_id ?? l.allocation, activity: l.activity ?? GENERAL }); }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => remove(l)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <LineForm draft={draft} setDraft={setDraft} onSave={add} saving={saving} drivers={drivers} monthKey={monthKey} />
        <div className="space-y-1 border-t border-border pt-3 text-sm">
          {subtotals.map((x) => <div key={x.id} className="flex justify-between"><span className="text-muted-foreground">{x.name}</span><span className="tabular-nums">{eur(x.sum, 2)}</span></div>)}
        </div>
        {lines.some((l) => !l.driver_id && l.allocation === "km") && (
          <div className="text-sm text-muted-foreground space-y-1">
            {!km.fallback && <p>Kilometerverdeling {label}: {km.shares.map((s) => `${nameOf(s.id).split(" ")[0]} ${fmtKm(s.km)} km (${Math.round(s.share * 100)}%)`).join(" · ")}</p>}
            {km.fallback && <p>{kmFallbackWarning(monthKey)}</p>}
          </div>
        )}
        {lines.some((l) => !l.driver_id && l.allocation === "uren") && (
          <p className="text-sm text-muted-foreground">
            {hours.fallback ? "Geen uren geregistreerd, dus gelijk verdeeld over wie gereden heeft."
              : `Urenverdeling ${label}: ${hours.shares.map((s) => `${nameOf(s.id).split(" ")[0]} ${fmtKm(s.hours)} uur (${Math.round(s.share * 100)}%)`).join(" · ")}`}
          </p>
        )}
        <div className="text-sm text-muted-foreground space-y-1 border-t border-border pt-3">
          <p>Gereden km {label}: {driverKm.map((d) => `${nameOf(d.id).split(" ")[0]} ${fmtKm(d.km)} km`).join(" · ") || "–"}</p>
          <p>Niet-toegewezen km: {fmtKm(gaps.reduce((s, g) => s + Math.max(0, g.km), 0))} km</p>
          {gaps.map((g) => (
            <p key={g.from.id + g.to.id} className="text-xs">
              {vehicleNames[g.vehicle_id] ?? "Wagen"}: {fmtKm(g.km)} km niet toegewezen tussen {g.from.date.split("-").reverse().join("/")} ({nameOf(g.from.driver_id).split(" ")[0]}) en {g.to.date.split("-").reverse().join("/")} ({nameOf(g.to.driver_id).split(" ")[0]})
            </p>
          ))}
        </div>
        <div className="flex justify-between border-t border-border pt-3 font-semibold">
          <span>Maandtotaal</span><span className="tabular-nums">{eur(total, 2)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
