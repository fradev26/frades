import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, ReferenceLine } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { isActiveResult, type OverviewMonth } from "@/lib/companyOverview";
import type { computeRange, DriverResult, ProfDriver } from "@/lib/profitability";
import { cn } from "@/lib/utils";
import { NEG, POS, shortLabel, tooltipStyle } from "./shared";

const LINE_COLORS = ["hsl(var(--foreground))", "hsl(var(--primary))", "hsl(var(--muted-foreground))", "hsl(var(--destructive))", "hsl(var(--ring))"];
const nf = (v: number, d = 1) => new Intl.NumberFormat("nl-BE", { maximumFractionDigits: d }).format(v);
const medal = (i: number) => ["🥇", "🥈", "🥉"][i] ?? String(i + 1);

const Kpi = ({ label, value }: { label: string; value: string }) => (
  <div><p className="text-xs text-muted-foreground">{label}</p><p className="font-semibold tabular-nums">{value}</p></div>
);

function DriverCard({ r }: { r: DriverResult }) {
  const ok = r.result >= 0;
  const max = Math.max(r.revenue, r.cost, 1);
  return (
    <Card className={cn("border-2", ok ? "border-green-600/30" : "border-destructive/40")}>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-semibold">{r.name}</h3>
          <Badge className={ok ? "bg-foreground text-background hover:bg-foreground" : ""} variant={ok ? "default" : "destructive"}>
            {ok ? "Rendabel" : "Kost meer dan opbrengst"}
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
            <p className="text-[11px] text-muted-foreground">Vaste wagenkosten {eur(r.carCost)} · Variabele wagenkosten (naar km) {eur(r.variableCost)}</p>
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

/** Result per driver. Other APEX revenue belongs to the company and is not part of these figures. */
export function DriversTab({ range, months, drivers, label }: { range: ReturnType<typeof computeRange>; months: OverviewMonth[]; drivers: ProfDriver[]; label: string }) {
  // Drivers who left (no cost share, no activity in the selection) are not shown.
  const shown = range.results.filter(isActiveResult);
  const ranked = [...shown].sort((a, b) => b.result - a.result);
  const trend = months.map((m) => {
    const row: Record<string, number | string | boolean> = { name: `${shortLabel(m.key)}${m.hasCosts ? "" : " *"}`, hasCosts: m.hasCosts };
    if (m.hasCosts) m.results.forEach((r) => { row[r.id] = Math.round(r.result); });
    return row;
  });
  const missingCostMonths = trend.filter((t) => !t.hasCosts).length;

  return (<>
    <p className="text-sm text-muted-foreground">Wie wat binnenbracht en welk deel van de kosten ieder draagt. APEX-omzet die je zelf invult, hoort bij het bedrijf en zit hier niet in.</p>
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
                {drivers.filter((d) => trend.some((t) => t[d.id] != null)).map((d, i) => (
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

    {range.kmWarnings.map((warning) => <p key={warning} className="text-sm text-muted-foreground">{warning}</p>)}
    <Card>
      <CardContent className="p-4 text-sm">
        {range.months.length === 1 ? (<>
        <span className="font-medium">Kost per chauffeur</span> = gedeeld gelijk {eur(range.months[0]?.equalTotal ?? 0, 2)} / {range.months[0]?.driverCount ?? 0} = <span className="font-semibold">{eur(range.months[0]?.costPerDriver ?? 0, 2)}</span> + vaste wagenkosten {eur(range.months[0]?.carTotal ?? 0, 2)}{range.months[0]?.carTotal ? ` (${range.months[0].carIds.map((id) => drivers.find((d) => d.id === id)?.name.split(" ")[0]).join(" en ")})` : ""} + variabele wagenkosten naar km ({eur(range.months[0]?.kmTotal ?? 0, 2)}) + eigen directe kosten (samen {eur(range.months[0]?.directTotal ?? 0, 2)})
        </>) : (<>
        <span className="font-medium">Kosten {label}</span> = {eur(range.totalCost, 2)}, per maand verdeeld:{" "}
        {range.months.filter((x) => x.totalCost > 0).map((x) => `${shortLabel(x.key)} gelijk ÷ ${x.driverCount} ${x.carTotal ? ` + wagen ${eur(x.carTotal)}` : ""} + naar km ${eur(x.kmTotal)}${x.directTotal ? ` + direct ${eur(x.directTotal)}` : ""}`).join(" · ") || "geen kosten"}
        </>)}
        <span className="text-muted-foreground"> · opbrengst per chauffeur = voltooide ritten (op ophaaltijd, Brusselse tijd, zelfde basis als de Omzet-pagina) + Uber-dagontvangsten, omgerekend naar excl. BTW, + externe omzet</span>
      </CardContent>
    </Card>
  </>);
}
