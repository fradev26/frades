import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, LogOut, Plus, Trash2, Settings2, AlertTriangle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveContainer, ComposedChart, BarChart, Bar, Line, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from "recharts";
import { useAuth } from "@/hooks/useAuth";
import { useProfitability, useExternalRevenue, monthKeyOf } from "@/hooks/useProfitability";
import { useApexRevenue, useTrackerSyncStatus, syncTrackerRevenue, TRACKER_SYNC_FROM, toApexLines, apexTable, type ApexRevenueRow } from "@/hooks/useApexRevenue";
import { overviewMonth, overviewRange, APEX_BRANDS, type OverviewMonth } from "@/lib/companyOverview";
import { externalForMonth } from "@/lib/profitability";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import fradesLogo from "@/assets/frades-logo.png";

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const TAXI = "#257de0", APEX = "#f47230";
const POS = "text-green-600 dark:text-green-400", NEG = "text-destructive";
const eur = (v: number, d = 0) => new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const shortLabel = (k: string) => `${SHORT[+k.slice(5) - 1]} ${k.slice(2, 4)}`;
const shift = (y: number, m: number, d: number) => { const t = new Date(Date.UTC(y, m + d, 1)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() }; };
const tooltipStyle = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" };
const parseAmount = (s: string) => { const n = Number(s.replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

type Mode = "month" | "year";

export default function AdminOverview() {
  const { isAdmin, signOut } = useAuth();
  const now = new Date();
  const [mode, setMode] = useState<Mode>("month");
  const [{ y, m }, setYM] = useState({ y: now.getFullYear(), m: now.getMonth() });

  // Selection: one month, or the calendar year up to the current month. The trend always shows 12 months.
  const selFrom = mode === "month" ? { y, m } : { y, m: 0 };
  const selTo = mode === "month" ? { y, m } : { y, m: y === now.getFullYear() ? now.getMonth() : 11 };
  const trendFrom = shift(selTo.y, selTo.m, -11);
  const { data, isLoading } = useProfitability(trendFrom.y, trendFrom.m, selTo.y, selTo.m);
  const { data: apexRows = [], isLoading: apexLoading } = useApexRevenue();
  const apex = useMemo(() => toApexLines(apexRows), [apexRows]);
  const fromKey = monthKeyOf(selFrom.y, selFrom.m), toKey = monthKeyOf(selTo.y, selTo.m);

  const sel = useMemo(() => data ? overviewRange(data.monthKeys.filter((k) => k >= fromKey && k <= toKey), data, apex) : null, [data, apex, fromKey, toKey]);
  const trend = useMemo(() => data ? data.monthKeys.map((k) => overviewMonth(k, data, apex)) : [], [data, apex]);
  const label = mode === "month" ? `${MONTHS[m]} ${y}` : `${y}${y === now.getFullYear() ? ` (t.e.m. ${MONTHS[now.getMonth()]})` : ""}`;
  const step = (d: number) => setYM(mode === "month" ? shift(y, m, d) : { y: y + d, m });

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-3">
          <img src={fradesLogo} alt="FRADES" className="h-7 w-auto" />
          <span className="font-semibold">Dashboard</span>
          <div className="flex-1" />
          {isAdmin && (
            <Button asChild variant="ghost" size="sm"><Link to="/admin"><Settings2 className="h-4 w-4 mr-1" />Volledig beheer</Link></Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => void signOut()}><LogOut className="h-4 w-4 mr-1" />Afmelden</Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold capitalize">{label}</h1>
            <p className="text-muted-foreground text-sm">Taxi en APEX samen · alle bedragen excl. BTW</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {([["month", "Maand"], ["year", "Jaar"]] as const).map(([v, l]) => (
                <Button key={v} size="sm" variant={mode === v ? "default" : "outline"} onClick={() => setMode(v)}>{l}</Button>
              ))}
            </div>
            <Button variant="outline" size="icon" onClick={() => step(-1)} aria-label="Vorige"><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon" onClick={() => step(1)} aria-label="Volgende"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>

        <Tabs defaultValue="overzicht">
          <TabsList>
            <TabsTrigger value="overzicht">Overzicht</TabsTrigger>
            <TabsTrigger value="winst">Winst / verlies</TabsTrigger>
            <TabsTrigger value="apex">APEX</TabsTrigger>
          </TabsList>

          {isLoading || apexLoading || !sel ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
          ) : (<>
            <TabsContent value="overzicht" className="space-y-6">
              <OverviewTab sel={sel} trend={trend} label={label} />
            </TabsContent>
            <TabsContent value="winst" className="space-y-6">
              <ProfitTab sel={sel} label={label} isAdmin={isAdmin} />
            </TabsContent>
            <TabsContent value="apex" className="space-y-6">
              <ApexTab sel={sel} rows={apexRows.filter((r) => r.month.slice(0, 7) >= fromKey && r.month.slice(0, 7) <= toKey)} toKey={toKey} label={label} isAdmin={isAdmin} names={Object.fromEntries((data?.drivers ?? []).map((d) => [d.id, d.name]))} />
            </TabsContent>
          </>)}
        </Tabs>
      </main>
    </div>
  );
}

type Sel = ReturnType<typeof overviewRange>;

const Tile = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "pos" | "neg" }) => (
  <Card><CardContent className="p-4">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={cn("text-2xl font-bold tabular-nums", tone === "pos" && POS, tone === "neg" && NEG)}>{value}</p>
    {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
  </CardContent></Card>
);

const NoCostsWarning = ({ keys }: { keys: string[] }) => keys.length === 0 ? null : (
  <Card className="border-destructive/40"><CardContent className="p-4 flex items-center gap-3 text-sm">
    <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
    <p>Nog geen kosten ingevuld voor {keys.map(shortLabel).join(", ")}. Het resultaat is daar te rooskleurig tot de kosten erin staan.</p>
  </CardContent></Card>
);

function OverviewTab({ sel, trend, label }: { sel: Sel; trend: OverviewMonth[]; label: string }) {
  const margin = sel.totalRevenue > 0 ? (sel.result / sel.totalRevenue) * 100 : 0;
  const apexShare = sel.totalRevenue > 0 ? (sel.apexRevenue / sel.totalRevenue) * 100 : 0;
  const sources: [string, number, string][] = [
    ["Taxi · eigen ritten", sel.fradesRevenue, TAXI],
    ["Taxi · Uber", sel.uberRevenue, TAXI],
    ...APEX_BRANDS.map((b) => [`APEX · ${b}`, sel.apexByBrand[b] ?? 0, APEX] as [string, number, string]),
    ...Object.entries(sel.apexByBrand).filter(([b]) => !(APEX_BRANDS as readonly string[]).includes(b)).map(([b, v]) => [`APEX · ${b}`, v, APEX] as [string, number, string]),
    ["APEX · externe omzet chauffeurs (Apex Tracker)", sel.apexExternal, APEX],
  ];
  const max = Math.max(1, ...sources.map((s) => s[1]));
  const chart = trend.map((t) => ({ name: shortLabel(t.key), Taxi: Math.round(t.taxiRevenue), APEX: Math.round(t.apexRevenue), Kosten: Math.round(t.cost), Resultaat: Math.round(t.result), hasCosts: t.hasCosts }));

  return (<>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Tile label="Totale omzet" value={eur(sel.totalRevenue)} sub={`Taxi ${eur(sel.taxiRevenue)} · APEX ${eur(sel.apexRevenue)}`} />
      <Tile label="Kosten" value={eur(sel.cost)} />
      <Tile label="Resultaat" value={eur(sel.result)} tone={sel.result >= 0 ? "pos" : "neg"} sub={`Marge ${margin.toFixed(1).replace(".", ",")} %`} />
      <Tile label="Aandeel APEX in omzet" value={`${apexShare.toFixed(0)} %`} />
    </div>
    <NoCostsWarning keys={sel.monthsWithoutCosts} />

    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Waar komt de omzet vandaan · <span className="capitalize">{label}</span></CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {sources.map(([name, v, color]) => (
          <div key={name}>
            <div className="flex justify-between text-sm"><span>{name}</span><span className="tabular-nums font-medium">{eur(v)}</span></div>
            <div className="h-2 rounded bg-muted overflow-hidden"><div className="h-full rounded" style={{ width: `${(v / max) * 100}%`, backgroundColor: color }} /></div>
          </div>
        ))}
      </CardContent>
    </Card>

    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Omzet en kosten per maand</CardTitle></CardHeader>
        <CardContent><div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `€${v}`} />
              <Tooltip formatter={(v: number) => eur(v)} contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="Taxi" stackId="o" fill={TAXI} stroke="hsl(var(--card))" strokeWidth={2} />
              <Bar dataKey="APEX" stackId="o" fill={APEX} stroke="hsl(var(--card))" strokeWidth={2} radius={[4, 4, 0, 0]} />
              <Line dataKey="Kosten" stroke="hsl(var(--foreground))" strokeWidth={2} dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div></CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Resultaat per maand</CardTitle></CardHeader>
        <CardContent><div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `€${v}`} />
              <Tooltip formatter={(v: number) => eur(v)} contentStyle={tooltipStyle}
                labelFormatter={(l: string) => chart.find((c) => c.name === l)?.hasCosts === false ? `${l} · geen kosten ingevuld` : l} />
              <ReferenceLine y={0} className="stroke-border" />
              <Bar dataKey="Resultaat" radius={[4, 4, 4, 4]}>
                {chart.map((c) => <Cell key={c.name} fill={c.Resultaat >= 0 ? "hsl(142, 71%, 40%)" : "hsl(var(--destructive))"} fillOpacity={c.hasCosts ? 1 : 0.35} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-muted-foreground mt-2">Lichte balken: maand zonder ingevulde kosten.</p>
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Per maand</CardTitle></CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Maand</TableHead><TableHead className="text-right">Taxi</TableHead><TableHead className="text-right">APEX</TableHead><TableHead className="text-right">Kosten</TableHead><TableHead className="text-right">Resultaat</TableHead></TableRow></TableHeader>
          <TableBody>
            {[...trend].reverse().map((t) => (
              <TableRow key={t.key}>
                <TableCell><span className="capitalize">{MONTHS[+t.key.slice(5) - 1]}</span> {t.key.slice(0, 4)}{!t.hasCosts && <span className="text-xs text-muted-foreground"> · geen kosten</span>}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(t.taxiRevenue)}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(t.apexRevenue)}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(t.cost)}</TableCell>
                <TableCell className={cn("text-right tabular-nums font-medium", t.result >= 0 ? POS : NEG)}>{eur(t.result)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </>);
}

function ProfitTab({ sel, label, isAdmin }: { sel: Sel; label: string; isAdmin: boolean }) {
  const taxiResult = sel.taxiRevenue - sel.cost;
  const rows = sel.results;
  const sum = (f: (r: Sel["results"][number]) => number) => rows.reduce((s, r) => s + f(r), 0);
  return (<>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Tile label="Taxi-omzet" value={eur(sel.taxiRevenue)} sub={`Eigen ritten ${eur(sel.fradesRevenue)} · Uber ${eur(sel.uberRevenue)}`} />
      <Tile label="Resultaat taxi (omzet − alle kosten)" value={eur(taxiResult)} tone={taxiResult >= 0 ? "pos" : "neg"} />
      <Tile label="Resultaat incl. APEX" value={eur(sel.result)} tone={sel.result >= 0 ? "pos" : "neg"} sub={`APEX ${eur(sel.apexRevenue)}`} />
    </div>
    <NoCostsWarning keys={sel.monthsWithoutCosts} />

    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Per persoon · <span className="capitalize">{label}</span></CardTitle>
        <p className="text-sm text-muted-foreground">Wie wat binnenbracht en welk deel van de kosten ieder draagt volgens de verdeelsleutel. Wie niet meer meedeelt in de kosten en geen activiteit had, staat hier niet meer.</p>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Naam</TableHead><TableHead className="text-right">Ritten</TableHead><TableHead className="text-right">Taxi-omzet</TableHead>
            <TableHead className="text-right">Externe omzet</TableHead><TableHead className="text-right">Kostenaandeel</TableHead><TableHead className="text-right">Resultaat</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="text-right tabular-nums">{r.completedRides}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(r.fradesRevenue + r.uberRevenue)}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(r.externalRevenue)}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(r.cost)}</TableCell>
                <TableCell className={cn("text-right tabular-nums font-medium", r.result >= 0 ? POS : NEG)}>{eur(r.result)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter><TableRow>
            <TableCell>Totaal</TableCell>
            <TableCell className="text-right tabular-nums">{sum((r) => r.completedRides)}</TableCell>
            <TableCell className="text-right tabular-nums">{eur(sum((r) => r.fradesRevenue + r.uberRevenue))}</TableCell>
            <TableCell className="text-right tabular-nums">{eur(sum((r) => r.externalRevenue))}</TableCell>
            <TableCell className="text-right tabular-nums">{eur(sum((r) => r.cost))}</TableCell>
            <TableCell className="text-right tabular-nums">{eur(sum((r) => r.result))}</TableCell>
          </TableRow></TableFooter>
        </Table>
        <p className="text-xs text-muted-foreground mt-3">
          Externe omzet (Apex Tracker) telt in het overzicht mee bij APEX. Omzet zonder chauffeur en APEX-omzet zitten niet in deze tabel.
          {isAdmin && <> Kosten en verdeelsleutel beheer je in <Link className="underline" to="/admin/profitability">Kost / Opbrengst</Link>.</>}
        </p>
      </CardContent>
    </Card>
  </>);
}

function ApexTab({ sel, rows, toKey, label, isAdmin, names }: { sel: Sel; rows: ApexRevenueRow[]; toKey: string; label: string; isAdmin: boolean; names: Record<string, string> }) {
  const qc = useQueryClient();
  const { data: external = [] } = useExternalRevenue();
  const [draft, setDraft] = useState({ month: toKey, brand: APEX_BRANDS[0] as string, description: "", amount: "" });
  const [saving, setSaving] = useState(false);
  useUpdateBlocker("apex-revenue-form", !!draft.amount || !!draft.description);
  const amount = parseAmount(draft.amount);
  const { data: sync } = useTrackerSyncStatus();
  const [syncing, setSyncing] = useState(false);
  const syncStale = !!sync?.last_error || (!!sync?.last_success_at && Date.now() - new Date(sync.last_success_at).getTime() > 3 * 3600_000);
  const trackerIsAutomatic = draft.brand === "Tracker" && draft.month >= TRACKER_SYNC_FROM;

  const refresh = () => qc.invalidateQueries({ queryKey: ["apex-revenue"] });
  const syncNow = async () => {
    setSyncing(true);
    try {
      await syncTrackerRevenue();
      toast.success("Tracker-omzet bijgewerkt");
    } catch {
      toast.error("Bijwerken mislukt. De laatst opgehaalde cijfers blijven staan.");
    } finally {
      setSyncing(false);
      void refresh();
      void qc.invalidateQueries({ queryKey: ["tracker-sync-status"] });
    }
  };
  const add = async () => {
    if (amount === null || !draft.amount || !draft.month || trackerIsAutomatic) return;
    setSaving(true);
    const { error } = await apexTable().insert({ month: `${draft.month}-01`, brand: draft.brand, description: draft.description.trim() || null, amount });
    setSaving(false);
    if (error) { toast.error(`Opslaan mislukt: ${error.message}`); return; }
    toast.success("APEX-omzet toegevoegd");
    setDraft({ ...draft, description: "", amount: "" });
    void refresh();
  };
  const remove = async (r: ApexRevenueRow) => {
    if (!confirm(`${r.brand} ${eur(r.amount, 2)} verwijderen?`)) return;
    const { error } = await apexTable().delete().eq("id", r.id);
    if (error) { toast.error(`Verwijderen mislukt: ${error.message}`); return; }
    toast.success("Verwijderd");
    void refresh();
  };
  const monthKeys = sel.months.map((m) => m.key);
  const extLines = external
    .map((e) => ({ e, amount: monthKeys.reduce((s, k) => s + externalForMonth({ driver_id: e.driver_id, startKey: e.start_month.slice(0, 7), endKey: e.end_month.slice(0, 7), amount: e.amount }, k), 0) }))
    .filter((x) => x.amount > 0);

  return (<>
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      <Tile label="APEX-omzet" value={eur(sel.apexRevenue)} />
      {APEX_BRANDS.map((b) => <Tile key={b} label={b} value={eur(sel.apexByBrand[b] ?? 0)} />)}
      <Tile label="Externe omzet chauffeurs" value={eur(sel.apexExternal)} />
    </div>

    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Omzet invullen</CardTitle>
        <p className="text-sm text-muted-foreground">Per maand, excl. BTW. Meerdere lijnen per maand mogen.</p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-[150px_170px_1fr_140px_auto] gap-2 items-center">
          <Input type="month" aria-label="Maand" value={draft.month} onChange={(e) => setDraft({ ...draft, month: e.target.value })} />
          <Select value={draft.brand} onValueChange={(v) => setDraft({ ...draft, brand: v })}>
            <SelectTrigger aria-label="Activiteit"><SelectValue /></SelectTrigger>
            <SelectContent>{APEX_BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
          </Select>
          <Input placeholder="Omschrijving (optioneel)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <Input inputMode="decimal" placeholder="€ excl. BTW" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
          <Button onClick={add} disabled={saving || !draft.amount || amount === null || !draft.month || trackerIsAutomatic}><Plus className="h-4 w-4 mr-1" />Toevoegen</Button>
        </div>
        {trackerIsAutomatic && <p className="text-sm text-muted-foreground mt-2">Tracker-omzet komt vanaf november 2026 automatisch binnen en hoef je niet meer in te vullen.</p>}
      </CardContent>
    </Card>

    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">APEX-omzet · <span className="capitalize">{label}</span></CardTitle>
          <Button size="sm" variant="outline" onClick={() => void syncNow()} disabled={syncing}><RefreshCw className={cn("h-4 w-4 mr-1", syncing && "animate-spin")} />Tracker bijwerken</Button>
        </div>
        <p className={cn("text-sm", syncStale ? NEG : "text-muted-foreground")}>
          Betaalde facturen van APEX Tracker komen elk uur automatisch binnen.
          {sync?.last_success_at && ` Laatst bijgewerkt: ${new Date(sync.last_success_at).toLocaleString("nl-BE", { dateStyle: "short", timeStyle: "short" })}.`}
          {sync?.last_error && " De laatste poging is mislukt."}
        </p>
      </CardHeader>
      <CardContent className="space-y-1">
        {rows.length === 0 && <p className="text-sm text-muted-foreground">Nog geen omzet in deze periode.</p>}
        {rows.map((r) => (
          <div key={r.id} className="flex items-center gap-3 py-1.5 border-b border-border last:border-0">
            <span className="w-20 text-sm text-muted-foreground">{shortLabel(r.month.slice(0, 7))}</span>
            <span className="flex-1 min-w-0 text-sm truncate">{r.brand}{r.description && <span className="text-muted-foreground"> · {r.description}</span>}</span>
            <span className="text-sm font-semibold tabular-nums">{eur(r.amount, 2)}</span>
            {r.source === "manual"
              ? <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Verwijderen" onClick={() => void remove(r)}><Trash2 className="h-4 w-4" /></Button>
              : <span className="text-xs text-muted-foreground">automatisch</span>}
          </div>
        ))}
      </CardContent>
    </Card>

    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Externe omzet van chauffeurs</CardTitle>
        <p className="text-sm text-muted-foreground">
          De externe omzet van de chauffeurs (zoals Apex Tracker tot en met oktober 2026) telt hier mee. Een bedrag over meerdere maanden wordt gelijk verdeeld; je ziet het deel dat in deze periode valt.
          {isAdmin && <> Beheren kan in <Link className="underline" to="/admin/profitability#externe-omzet">Kost / Opbrengst</Link>.</>}
        </p>
      </CardHeader>
      <CardContent className="space-y-1">
        {extLines.length === 0 && <p className="text-sm text-muted-foreground">Geen externe omzet in deze periode.</p>}
        {extLines.map(({ e, amount: a }) => (
          <div key={e.id} className="flex items-center gap-3 py-1.5 border-b border-border last:border-0 text-sm">
            <span className="w-32 truncate">{names[e.driver_id] ?? "Chauffeur"}</span>
            <span className="flex-1 min-w-0 truncate">{e.source}{e.description && <span className="text-muted-foreground"> · {e.description}</span>}</span>
            <span className="font-semibold tabular-nums">{eur(a, 2)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  </>);
}
