import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Euro, Receipt, Scale, Percent, AlertTriangle } from "lucide-react";
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, ReferenceLine,
} from "recharts";
import { AdminLayout } from "@/components/admin/AdminLayout";
import StatsCard from "@/components/admin/StatsCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MonthlyCostsCard, eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { useProfitability, useFirstDataMonth, monthKeyOf } from "@/hooks/useProfitability";
import { ExternalRevenueCard } from "@/components/admin/profitability/ExternalRevenueCard";
import { computeMonth, computeRange, type DriverResult } from "@/lib/profitability";
import { CostSplitCard } from "@/components/admin/profitability/CostSplitCard";
import { BalanceCard } from "@/components/admin/profitability/BalanceCard";
import { CurrentAccountCard } from "@/components/admin/profitability/CurrentAccountCard";
import { cn } from "@/lib/utils";
import { isActiveResult, overviewRange } from "@/lib/companyOverview";
import { toApexLines, useApexRevenue } from "@/hooks/useApexRevenue";
import { Link } from "react-router-dom";

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const LINE_COLORS = ["hsl(var(--foreground))", "hsl(var(--primary))", "hsl(var(--muted-foreground))", "hsl(var(--destructive))", "hsl(var(--ring))"];
const POS = "text-green-600 dark:text-green-400";
const NEG = "text-destructive";

const shift = (y: number, m: number, d: number) => { const t = new Date(Date.UTC(y, m + d, 1)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() }; };
const tooltipStyle = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" };
const nf = (v: number, d = 1) => new Intl.NumberFormat("nl-BE", { maximumFractionDigits: d }).format(v);

function DriverCard({ r }: { r: DriverResult }) {
  const ok = r.result >= 0;
  const max = Math.max(r.revenue, r.cost, 1);
  return (
    <Card className={cn("border-2", ok ? "border-green-600/30" : "border-destructive/40")}>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-semibold">{r.name}</h3>
          <Badge className={ok ? "bg-foreground text-background hover:bg-foreground" : ""} variant={ok ? "default" : "destructive"}>
            {ok ? "Rendabel" : "Kost meer dan hij opbrengt"}
          </Badge>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Resultaat</p>
          <p className={cn("text-3xl font-bold tabular-nums", ok ? POS : NEG)}>{eur(r.result)}</p>
        </div>
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-xs"><span>Opbrengst</span><span className="font-medium tabular-nums">{eur(r.revenue)}</span></div>
            <div className="h-3 rounded bg-muted overflow-hidden"><div className="h-full bg-green-600" style={{ width: `${(r.revenue / max) * 100}%` }} /></div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Eigen ritten {eur(r.fradesRevenue)} · Uber-dagontvangsten {eur(r.uberRevenue)} · Externe omzet {eur(r.externalRevenue)}</p>
          </div>
          <div>
            <div className="flex justify-between text-xs"><span>Toegewezen kost</span><span className="font-medium tabular-nums">{r.hasCostShare || r.directCost ? eur(r.cost) : "geen kostenaandeel"}</span></div>
            <div className="h-3 rounded bg-muted overflow-hidden"><div className="h-full bg-destructive" style={{ width: `${(r.cost / max) * 100}%` }} /></div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Gedeeld (gelijk) {r.hasCostShare ? eur(r.equalCost) : "geen"} · Directe kosten {eur(r.directCost)}</p>
            <p className="text-[11px] text-muted-foreground">Variabele wagenkosten (naar km) {eur(r.variableCost, 2)}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm border-t border-border pt-3">
          <Kpi label="Voltooide ritten" value={String(r.completedRides)} />
          <Kpi label="Omzet per rit" value={r.completedRides ? eur(r.revenuePerRide, 2) : "—"} />
          <Kpi label="Annulaties" value={String(r.cancelledRides)} />
          <Kpi label="Gem. beoordeling" value={r.rating ? `★ ${nf(r.rating, 2)}` : "—"} />
        </div>
        <div className="rounded-md bg-muted p-3 text-sm">
          <p className="text-xs text-muted-foreground">Break-even</p>
          {ok ? <p className="font-medium">Kost gedekt</p> : (
            <p className="font-medium">
              Nog {eur(r.breakEvenRevenue)} omzet nodig
              {r.breakEvenRides != null ? ` ≈ ${r.breakEvenRides} ritten aan ${eur(r.revenuePerRide, 2)}` : " (geen gemiddelde ritprijs deze maand)"}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
const MonthSelect = ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { y: number; m: number }[] }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className="w-[160px] capitalize"><SelectValue /></SelectTrigger>
    <SelectContent>{options.map((o) => <SelectItem key={monthKeyOf(o.y, o.m)} value={monthKeyOf(o.y, o.m)} className="capitalize">{MONTHS[o.m]} {o.y}</SelectItem>)}</SelectContent>
  </Select>
);
const Kpi = ({ label, value }: { label: string; value: string }) => (
  <div><p className="text-xs text-muted-foreground">{label}</p><p className="font-semibold tabular-nums">{value}</p></div>
);

export default function AdminProfitability() {
  const now = new Date();
  const [{ y, m }, setYM] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [trendMonths, setTrendMonths] = useState<6 | 12>(6);
  const [mode, setMode] = useState<"month" | "range" | "total">("month");
  const [rangeFrom, setRangeFrom] = useState(monthKeyOf(...Object.values(shift(now.getFullYear(), now.getMonth(), -2)) as [number, number]));
  const [rangeTo, setRangeTo] = useState(monthKeyOf(now.getFullYear(), now.getMonth()));
  const [editMonth, setEditMonth] = useState(monthKeyOf(now.getFullYear(), now.getMonth()));
  const { data: firstMonth } = useFirstDataMonth();
  const parse = (k: string) => { const [yy, mm] = k.split("-").map(Number); return { y: yy, m: mm - 1 }; };
  const curKey = monthKeyOf(now.getFullYear(), now.getMonth());
  const qStart = shift(now.getFullYear(), now.getMonth(), -(now.getMonth() % 3));
  const quick: [string, string, string][] = [
    ["Dit kwartaal", monthKeyOf(qStart.y, qStart.m), curKey],
    ["Vorig kwartaal", monthKeyOf(...(Object.values(shift(qStart.y, qStart.m, -3)) as [number, number])), monthKeyOf(...(Object.values(shift(qStart.y, qStart.m, -1)) as [number, number]))],
    ["Dit jaar", `${now.getFullYear()}-01`, curKey],
    ...([3, 6, 12].map((n) => [`Laatste ${n} mnd`, monthKeyOf(...(Object.values(shift(now.getFullYear(), now.getMonth(), -(n - 1))) as [number, number])), curKey]) as [string, string, string][]),
  ];
  const sel = mode === "month" ? { from: { y, m }, to: { y, m } }
    : mode === "total" ? { from: firstMonth ? parse(firstMonth) : { y: 2025, m: 0 }, to: { y: now.getFullYear(), m: now.getMonth() } }
    : (() => { const a = parse(rangeFrom), b = parse(rangeTo); return rangeFrom <= rangeTo ? { from: a, to: b } : { from: b, to: a }; })();
  const trendStart = shift(sel.to.y, sel.to.m, -(trendMonths - 1));
  const loadFrom = monthKeyOf(trendStart.y, trendStart.m) < monthKeyOf(sel.from.y, sel.from.m) ? trendStart : sel.from;
  const { data, isLoading } = useProfitability(loadFrom.y, loadFrom.m, sel.to.y, sel.to.m);
  const { data: apexRows, isLoading: apexLoading, isError: apexError } = useApexRevenue();
  const key = monthKeyOf(y, m);
  const fromKey = monthKeyOf(sel.from.y, sel.from.m), toKey = monthKeyOf(sel.to.y, sel.to.m);
  const label = mode === "month" ? `${MONTHS[m]} ${y}` : mode === "total" ? "alle maanden" : `${MONTHS[sel.from.m]} ${sel.from.y} – ${MONTHS[sel.to.m]} ${sel.to.y}`;

  const month = useMemo(() => {
    if (!data) return null;
    const keys = data.monthKeys.filter((k) => k >= fromKey && k <= toKey);
    return computeRange(keys, data.drivers, data.rides, data.receipts, data.costs, data.splits, data.external);
  }, [data, fromKey, toKey]);
  // Company totals, identical to the overview (taxi + APEX). APEX revenue entered there belongs to no driver.
  const company = useMemo(() => {
    if (!data || !apexRows) return null;
    return overviewRange(data.monthKeys.filter((k) => k >= fromKey && k <= toKey), data, toApexLines(apexRows));
  }, [data, apexRows, fromKey, toKey]);
  const trend = useMemo(() => {
    if (!data) return [];
    const lower = mode === "month" ? monthKeyOf(...Object.values(shift(sel.to.y, sel.to.m, -(trendMonths - 1))) as [number, number]) : fromKey;
    return data.monthKeys.filter((k) => k >= lower && k <= toKey).map((k) => {
      const c = computeMonth(k, data.drivers, data.rides, data.receipts, data.costs, data.splits, data.external);
      const [yy, mm] = k.split("-").map(Number);
      const row: Record<string, number | string | null | boolean> = { name: `${SHORT[mm - 1]} ${String(yy).slice(2)}${c.hasCosts ? "" : " *"}`, hasCosts: c.hasCosts };
      c.results.forEach((r) => { row[r.id] = c.hasCosts && isActiveResult(r) ? Math.round(r.result) : null; });
      return row;
    });
  }, [data, toKey, fromKey, mode, trendMonths, sel.to.y, sel.to.m]);

  const monthOptions = Array.from({ length: Math.max(24, firstMonth ? (now.getFullYear() - +firstMonth.slice(0, 4)) * 12 + now.getMonth() - (+firstMonth.slice(5) - 1) + 1 : 24) }, (_, i) => shift(now.getFullYear(), now.getMonth(), -i));
  // Drivers who left (no cost share, no activity in the selection) are not shown.
  const shown = month ? month.results.filter(isActiveResult) : [];
  const ranked = [...shown].sort((a, b) => b.result - a.result);
  const medal = (i: number) => ["🥇", "🥈", "🥉"][i] ?? String(i + 1);
  const margin = company && company.totalRevenue > 0 ? (company.result / company.totalRevenue) * 100 : 0;
  const missingCostMonths = trend.filter((t) => !t.hasCosts).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Kost / Opbrengst</h1>
            <p className="text-muted-foreground">Bedrijf en rendabiliteit per chauffeur · alle bedragen excl. BTW</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {([["month", "Maand"], ["range", "Periode"], ["total", "Totaal"]] as const).map(([v, l]) => (
                <Button key={v} size="sm" variant={mode === v ? "default" : "outline"} onClick={() => setMode(v)}>{l}</Button>
              ))}
            </div>
            {mode === "range" && (
              <>
                <MonthSelect value={rangeFrom} onChange={setRangeFrom} options={monthOptions} />
                <span className="text-muted-foreground">t.e.m.</span>
                <MonthSelect value={rangeTo} onChange={setRangeTo} options={monthOptions} />
                <div className="flex flex-wrap gap-1 w-full">
                  {quick.map(([l, a, b]) => (
                    <Button key={l} size="sm" variant={rangeFrom === a && rangeTo === b ? "default" : "outline"} className="h-7 text-xs" onClick={() => { setRangeFrom(a); setRangeTo(b); }}>{l}</Button>
                  ))}
                </div>
              </>
            )}
            {mode === "month" && <>
            <Button variant="outline" size="icon" onClick={() => setYM(shift(y, m, -1))} aria-label="Vorige maand"><ChevronLeft className="h-4 w-4" /></Button>
            <Select value={key} onValueChange={(v) => { const [yy, mm] = v.split("-").map(Number); setYM({ y: yy, m: mm - 1 }); }}>
              <SelectTrigger className="w-[180px] capitalize"><SelectValue /></SelectTrigger>
              <SelectContent>
                {monthOptions.map((o) => <SelectItem key={monthKeyOf(o.y, o.m)} value={monthKeyOf(o.y, o.m)} className="capitalize">{MONTHS[o.m]} {o.y}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={() => setYM(shift(y, m, 1))} aria-label="Volgende maand"><ChevronRight className="h-4 w-4" /></Button>
            </>}
          </div>
        </div>

        {apexError && !company && (
          <Card className="border-destructive/40"><CardContent className="p-4 text-sm">De APEX-omzet kon niet geladen worden, dus het totaal kan niet correct getoond worden. Vernieuw de pagina.</CardContent></Card>
        )}
        {isLoading || apexLoading || !month || !company ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard icon={Euro} label="Totale opbrengst" value={eur(company.totalRevenue)} />
              <StatsCard icon={Receipt} label="Totale kosten" value={eur(company.cost)} />
              <StatsCard icon={Scale} label="Nettoresultaat" value={eur(company.result)} statusColor={company.result >= 0 ? "green" : "red"} />
              <StatsCard icon={Percent} label="Marge" value={`${nf(margin)} %`} statusColor={margin >= 0 ? "green" : "red"} />
            </div>

            <Card>
              <CardContent className="p-4 text-sm space-y-2">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2">
                  <Kpi label="Eigen ritten" value={eur(company.fradesRevenue, 2)} />
                  <Kpi label="Uber" value={eur(company.uberRevenue, 2)} />
                  <Kpi label="Externe omzet chauffeurs (Apex Tracker)" value={eur(company.apexExternal, 2)} />
                  <Kpi label="Andere APEX-omzet" value={eur(company.apexManual, 2)} />
                </div>
                <p className="text-muted-foreground">
                  Andere APEX-omzet vul je in bij <Link className="underline" to="/dashboard">Overzicht (taxi + APEX)</Link> en telt hier automatisch mee.
                  Ze hoort bij het bedrijf en niet bij een chauffeur, dus ze zit niet in de cijfers per chauffeur hieronder.
                </p>
              </CardContent>
            </Card>

            {mode === "month" && month.monthsWithoutCosts.length > 0 && (
              <Card className="border-destructive/40">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
                  <p className="flex-1 text-sm">Voor <span className="capitalize">{label}</span> zijn nog geen kosten ingevuld. De opbrengst wordt al getoond; het resultaat is pas correct na het invullen van de kosten.</p>
                  <Button size="sm" onClick={() => document.getElementById("kosten")?.scrollIntoView({ behavior: "smooth" })}>Kosten invullen</Button>
                </CardContent>
              </Card>
            )}

            {mode !== "month" && month.monthsWithoutCosts.length > 0 && (
              <Card className="border-destructive/40">
                <CardContent className="p-4 flex items-center gap-3 text-sm">
                  <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
                  <p>{month.monthsWithoutCosts.length} maand(en) in deze periode zonder ingevulde kosten: {month.monthsWithoutCosts.map((k) => `${SHORT[+k.slice(5) - 1]} ${k.slice(2, 4)}`).join(", ")}.</p>
                </CardContent>
              </Card>
            )}

            {month.monthsWithoutSplit.length > 0 && (
              <Card className="border-destructive/40">
                <CardContent className="p-4 flex items-center gap-3 text-sm">
                  <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
                  <p>Geen verdeelsleutel voor {month.monthsWithoutSplit.map((k) => `${SHORT[+k.slice(5) - 1]} ${k.slice(2, 4)}`).join(", ")} — de kosten worden daar over alle chauffeurs verdeeld.</p>
                </CardContent>
              </Card>
            )}

            {month.kmWarnings.map((warning) => <p key={warning} className="text-sm text-muted-foreground">{warning}</p>)}
            <Card>
              <CardContent className="p-4 text-sm">
                {mode === "month" ? (<>
                <span className="font-medium">Kost per chauffeur</span> = gedeeld gelijk {eur(month.months[0]?.equalTotal ?? 0, 2)} / {month.months[0]?.driverCount ?? 0} = <span className="font-semibold">{eur(month.months[0]?.costPerDriver ?? 0, 2)}</span> + variabele wagenkosten naar km ({eur(month.months[0]?.kmTotal ?? 0, 2)}) + eigen directe kosten (samen {eur(month.months[0]?.directTotal ?? 0, 2)})
                </>) : (<>
                <span className="font-medium">Kosten {label}</span> = {eur(month.totalCost, 2)}, per maand verdeeld:{" "}
                {month.months.filter((x) => x.totalCost > 0).map((x) => `${SHORT[+x.key.slice(5) - 1]} ${x.key.slice(2, 4)} gelijk ÷ ${x.driverCount} + naar km ${eur(x.kmTotal)}${x.directTotal ? ` + direct ${eur(x.directTotal)}` : ""}`).join(" · ") || "geen kosten"}
                </>)}
                <span className="text-muted-foreground"> · opbrengst per chauffeur = voltooide ritten (op ophaaltijd, Brusselse tijd, zelfde basis als de Omzet-pagina) + Uber-dagontvangsten, omgerekend naar excl. BTW, + externe omzet</span>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {shown.map((r) => <DriverCard key={r.id} r={r} />)}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">Opbrengst vs kost per chauffeur</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={shown.map((r) => ({ name: r.name.split(" ")[0], Opbrengst: Math.round(r.revenue), Kost: Math.round(r.cost), Resultaat: Math.round(r.result) }))}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `€${v}`} />
                        <Tooltip formatter={(v: number) => eur(v)} contentStyle={tooltipStyle} />
                        <Legend />
                        <ReferenceLine y={0} className="stroke-border" />
                        <Bar dataKey="Opbrengst" fill="hsl(142, 71%, 40%)" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Kost" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                        <Line dataKey="Resultaat" stroke="hsl(var(--foreground))" strokeWidth={2} dot={{ r: 5 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">Nettoresultaat per chauffeur per maand</CardTitle>
                  <div className={cn("flex gap-1", mode !== "month" && "hidden")}>
                    {([6, 12] as const).map((n) => (
                      <Button key={n} size="sm" variant={trendMonths === n ? "default" : "outline"} className="h-7 text-xs" onClick={() => setTrendMonths(n)}>{n} mnd</Button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trend}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `€${v}`} />
                        <Tooltip formatter={(v: number) => eur(v)} contentStyle={tooltipStyle}
                          labelFormatter={(l: string) => (String(l).endsWith("*") ? `${String(l).slice(0, -2)} — geen kosten ingevuld` : l)} />
                        <Legend />
                        <ReferenceLine y={0} className="stroke-border" />
                        {(data?.drivers ?? []).map((d, i) => (
                          <Line key={d.id} dataKey={d.id} name={d.name} stroke={LINE_COLORS[i % LINE_COLORS.length]} strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {missingCostMonths > 0 && <p className="text-xs text-muted-foreground mt-2">* geen kosten ingevuld — die maanden worden niet getekend.</p>}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Ranglijst op resultaat</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {ranked.map((r, i) => (
                  <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                    <span className="w-6 text-center font-semibold">{medal(i)}</span>
                    <span className="flex-1 font-medium truncate">{r.name}</span>
                    <span className="text-xs text-muted-foreground hidden sm:inline">{r.completedRides} ritten · {eur(r.revenue)} opbrengst</span>
                    <span className={cn("font-semibold tabular-nums", r.result >= 0 ? POS : NEG)}>{eur(r.result)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}

        <CostSplitCard drivers={data?.drivers ?? []} />
        <ExternalRevenueCard drivers={data?.drivers ?? []} />
        <BalanceCard drivers={data?.drivers ?? []} />
        <CurrentAccountCard drivers={data?.drivers ?? []} />

        {(() => {
          const ek = mode === "month" ? key : editMonth;
          const e = parse(ek), ep = shift(e.y, e.m, -1);
          const el = `${MONTHS[e.m]} ${e.y}`;
          return (<>
            {mode !== "month" && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Bewerk maand</span>
                <MonthSelect value={editMonth} onChange={setEditMonth} options={monthOptions} />
              </div>
            )}
            <MonthlyCostsCard monthDate={`${ek}-01`} prevMonthDate={`${monthKeyOf(ep.y, ep.m)}-01`} label={el} drivers={data?.drivers ?? []} />
          </>);
        })()}
      </div>
    </AdminLayout>
  );
}
