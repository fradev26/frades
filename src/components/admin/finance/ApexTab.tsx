import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExternalRevenueCard } from "@/components/admin/profitability/ExternalRevenueCard";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { apexTable, type ApexRevenueRow } from "@/hooks/useApexRevenue";
import { syncTrackerRevenue, useTrackerSync } from "@/hooks/useTrackerSync";
import { APEX_BRANDS } from "@/lib/companyOverview";
import type { ProfDriver } from "@/lib/profitability";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import { cn } from "@/lib/utils";
import { NEG, Tile, shortLabel, type Selection } from "./shared";

// Value of the "who realised it" menu for revenue that belongs to the company only.
const COMPANY = "company";
const toDriverId = (v: string) => (v === COMPANY ? null : v);

function WhoSelect({ value, onChange, drivers, className }: { value: string; onChange: (v: string) => void; drivers: ProfDriver[]; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className} aria-label="Gerealiseerd door"><SelectValue placeholder="Gerealiseerd door" /></SelectTrigger>
      <SelectContent>
        {drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
        <SelectItem value={COMPANY}>Niemand (enkel bedrijf)</SelectItem>
      </SelectContent>
    </Select>
  );
}

const parseAmount = (s: string) => { const n = Number(s.replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

/** All APEX revenue: entering the other activities, and the external revenue that Apex Tracker delivers. */
export function ApexTab({ sel, rows, fromKey, toKey, label, drivers }: { sel: Selection; rows: ApexRevenueRow[]; fromKey: string; toKey: string; label: string; drivers: ProfDriver[] }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState({ month: toKey, brand: APEX_BRANDS[0] as string, description: "", amount: "", who: "" });
  const [saving, setSaving] = useState(false);
  useUpdateBlocker("apex-revenue-form", !!draft.amount || !!draft.description);
  const amount = parseAmount(draft.amount);
  const { data: sync } = useTrackerSync();
  const [syncing, setSyncing] = useState(false);
  const syncStale = !!sync?.last_error || (!!sync?.last_success_at && Date.now() - new Date(sync.last_success_at).getTime() > 3 * 3600_000);

  const refresh = () => {
    for (const k of ["apex-revenue", "driver-balance", "my-balance", "driver-leaderboard"]) void qc.invalidateQueries({ queryKey: [k] });
  };
  const syncNow = async () => {
    setSyncing(true);
    try {
      await syncTrackerRevenue();
      toast.success("Tracker-omzet bijgewerkt");
    } catch {
      toast.error("Bijwerken mislukt. De laatst opgehaalde cijfers blijven staan.");
    } finally {
      setSyncing(false);
      for (const k of ["tracker-sync", "monthly-external-revenue", "profitability"]) void qc.invalidateQueries({ queryKey: [k] });
    }
  };
  const add = async () => {
    if (amount === null || !draft.amount || !draft.month || !draft.who) return;
    setSaving(true);
    const { error } = await apexTable().insert({ month: `${draft.month}-01`, brand: draft.brand, description: draft.description.trim() || null, amount, driver_id: toDriverId(draft.who) });
    setSaving(false);
    if (error) { toast.error(`Opslaan mislukt: ${error.message}`); return; }
    toast.success("APEX-omzet toegevoegd");
    setDraft({ ...draft, description: "", amount: "" });
    refresh();
  };
  const setWho = async (r: ApexRevenueRow, who: string) => {
    const { error } = await apexTable().update({ driver_id: toDriverId(who) }).eq("id", r.id);
    if (error) { toast.error(`Opslaan mislukt: ${error.message}`); return; }
    toast.success("Bijgewerkt");
    refresh();
  };
  const remove = async (r: ApexRevenueRow) => {
    if (!confirm(`${r.brand} ${eur(r.amount, 2)} verwijderen?`)) return;
    const { error } = await apexTable().delete().eq("id", r.id);
    if (error) { toast.error(`Verwijderen mislukt: ${error.message}`); return; }
    toast.success("Verwijderd");
    refresh();
  };
  return (<>
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      <Tile label="APEX-omzet" value={eur(sel.apexRevenue)} />
      {APEX_BRANDS.map((b) => <Tile key={b} label={b} value={eur(sel.apexByBrand[b] ?? 0)} />)}
      <Tile label="Externe omzet chauffeurs" value={eur(sel.apexExternal)} />
    </div>

    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Omzet invullen</CardTitle>
        <p className="text-sm text-muted-foreground">Per maand, excl. BTW. Meerdere lijnen per maand mogen. Wat je hier invult, telt automatisch mee in het totaal, en ook in de balans en het saldo van wie de omzet gerealiseerd heeft. APEX Tracker komt automatisch binnen en vul je nooit in.</p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[150px_160px_200px_1fr_130px_auto] gap-2 items-center">
          <Input type="month" aria-label="Maand" value={draft.month} onChange={(e) => setDraft({ ...draft, month: e.target.value })} />
          <Select value={draft.brand} onValueChange={(v) => setDraft({ ...draft, brand: v })}>
            <SelectTrigger aria-label="Activiteit"><SelectValue /></SelectTrigger>
            <SelectContent>{APEX_BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
          </Select>
          <WhoSelect value={draft.who} onChange={(who) => setDraft({ ...draft, who })} drivers={drivers} />
          <Input placeholder="Omschrijving (optioneel)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <Input inputMode="decimal" placeholder="€ excl. BTW" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
          <Button onClick={add} disabled={saving || !draft.amount || amount === null || !draft.month || !draft.who}><Plus className="h-4 w-4 mr-1" />Toevoegen</Button>
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Ingevulde omzet · <span className="capitalize">{label}</span></CardTitle></CardHeader>
      <CardContent className="space-y-1">
        {rows.length === 0 && <p className="text-sm text-muted-foreground">Nog niets ingevuld voor deze periode.</p>}
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 py-1.5 border-b border-border last:border-0">
            <span className="w-20 text-sm text-muted-foreground">{shortLabel(r.month.slice(0, 7))}</span>
            <span className="flex-1 min-w-0 text-sm truncate">{r.brand}{r.description && <span className="text-muted-foreground"> · {r.description}</span>}</span>
            <WhoSelect value={r.driver_id ?? COMPANY} onChange={(who) => void setWho(r, who)} drivers={drivers} className="h-8 w-[200px] order-last sm:order-none" />
            <span className="text-sm font-semibold tabular-nums">{eur(r.amount, 2)}</span>
            <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Verwijderen" onClick={() => void remove(r)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </CardContent>
    </Card>

    <ExternalRevenueCard
      drivers={drivers} fromKey={fromKey} toKey={toKey}
      action={<Button size="sm" variant="outline" onClick={() => void syncNow()} disabled={syncing}><RefreshCw className={cn("h-4 w-4 mr-1", syncing && "animate-spin")} />Tracker bijwerken</Button>}
      status={<p className={cn("text-sm", syncStale ? NEG : "text-muted-foreground")}>
        Betaalde facturen van APEX Tracker komen elk uur automatisch binnen.
        {sync?.last_success_at && ` Laatst bijgewerkt: ${new Date(sync.last_success_at).toLocaleString("nl-BE", { dateStyle: "short", timeStyle: "short" })}.`}
        {sync?.last_error && " De laatste poging is mislukt."}
      </p>}
    />
  </>);
}
