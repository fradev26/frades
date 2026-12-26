import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import RevenueDiary from "@/components/admin/RevenueDiary";
import { ApexTab } from "@/components/admin/finance/ApexTab";
import { EmployeeBalances } from "@/components/admin/finance/EmployeeBalances";
import { OverviewTab } from "@/components/admin/finance/OverviewTab";
import { MONTHS, Tile, Warning, shortLabel } from "@/components/admin/finance/shared";
import { BalanceCard } from "@/components/admin/profitability/BalanceCard";
import { CostSplitCard } from "@/components/admin/profitability/CostSplitCard";
import { CurrentAccountCard } from "@/components/admin/profitability/CurrentAccountCard";
import { MonthlyCostsCard, eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toApexLines, useApexRevenue } from "@/hooks/useApexRevenue";
import { monthKeyOf, useFirstDataMonth, useProfitability } from "@/hooks/useProfitability";
import { activityResults } from "@/lib/activities";
import { overviewMonth, overviewRange } from "@/lib/companyOverview";
import { computeRange, sharingDriverIds } from "@/lib/profitability";

type Mode = "month" | "year" | "range" | "total";
const TABS = [["overzicht", "Overzicht"], ["dag", "Taxi per dag"], ["apex", "APEX"], ["kosten", "Kosten"], ["saldo", "Saldo's"]] as const;

const shiftKey = (key: string, months: number) => {
  const d = new Date(Date.UTC(+key.slice(0, 4), +key.slice(5) - 1 + months, 1));
  return monthKeyOf(d.getUTCFullYear(), d.getUTCMonth());
};
const ym = (key: string): [number, number] => [+key.slice(0, 4), +key.slice(5) - 1];
const monthLabel = (key: string) => `${MONTHS[+key.slice(5) - 1]} ${key.slice(0, 4)}`;

const MonthSelect = ({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: string[]; label: string }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className="w-[170px] capitalize" aria-label={label}><SelectValue /></SelectTrigger>
    <SelectContent>{options.map((k) => <SelectItem key={k} value={k} className="capitalize">{monthLabel(k)}</SelectItem>)}</SelectContent>
  </Select>
);

/** The one financial screen: company totals, balance per employee, APEX revenue, costs and balances for a chosen period. */
export default function AdminFinance() {
  const now = new Date();
  const curKey = monthKeyOf(now.getFullYear(), now.getMonth());
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([v]) => v === params.get("tab")) ? params.get("tab")! : "overzicht";
  const setTab = (v: string) => setParams(v === "overzicht" ? {} : { tab: v }, { replace: true });

  const [mode, setMode] = useState<Mode>("month");
  const [monthKey, setMonthKey] = useState(curKey);
  const [year, setYear] = useState(now.getFullYear());
  const [rangeFrom, setRangeFrom] = useState(shiftKey(curKey, -2));
  const [rangeTo, setRangeTo] = useState(curKey);
  const [editMonth, setEditMonth] = useState(curKey);
  const { data: firstMonth } = useFirstDataMonth();

  const [fromKey, toKey] = mode === "month" ? [monthKey, monthKey]
    : mode === "year" ? [`${year}-01`, year === now.getFullYear() ? curKey : `${year}-12`]
    : mode === "total" ? [firstMonth ?? "2025-01", curKey]
    : [rangeFrom, rangeTo].sort();
  // One month is shown with the 11 months before it; a longer selection shows its own months.
  const trendFrom = mode === "month" ? shiftKey(toKey, -11) : fromKey;
  const { data, isLoading, isError } = useProfitability(...ym(trendFrom), ...ym(toKey));
  const { data: apexRows, isLoading: apexLoading, isError: apexError } = useApexRevenue();

  const view = useMemo(() => {
    if (!data || !apexRows) return null;
    const apex = toApexLines(apexRows);
    const keys = data.monthKeys.filter((k) => k >= fromKey && k <= toKey);
    const company = overviewRange(keys, data, apex);
    return {
      company, activities: activityResults(company, data.costs, keys),
      range: computeRange(keys, data.drivers, data.rides, data.receipts, data.costs, data.splits, data.external),
      months: data.monthKeys.map((k) => overviewMonth(k, data, apex)),
      apexRows: apexRows.filter((r) => r.month.slice(0, 7) >= fromKey && r.month.slice(0, 7) <= toKey),
    };
  }, [data, apexRows, fromKey, toKey]);

  const label = mode === "month" ? monthLabel(monthKey)
    : mode === "year" ? `${year}${year === now.getFullYear() ? ` (t.e.m. ${MONTHS[now.getMonth()]})` : ""}`
    : mode === "total" ? "Alle maanden" : `${monthLabel(fromKey)} – ${monthLabel(toKey)}`;
  const step = (d: number) => (mode === "year" ? setYear(year + d) : setMonthKey(shiftKey(monthKey, d)));

  const oldest = [firstMonth ?? curKey, shiftKey(curKey, -23)].sort()[0];
  const monthOptions: string[] = [];
  for (let k = monthKey > curKey ? monthKey : curKey; k >= oldest || k >= monthKey; k = shiftKey(k, -1)) monthOptions.push(k);
  const quarter = shiftKey(curKey, -(now.getMonth() % 3));
  const quick: [string, string, string][] = [
    ["Dit kwartaal", quarter, curKey],
    ["Vorig kwartaal", shiftKey(quarter, -3), shiftKey(quarter, -1)],
    ...[3, 6, 12].map((n): [string, string, string] => [`Laatste ${n} mnd`, shiftKey(curKey, 1 - n), curKey]),
  ];

  const drivers = data?.drivers ?? [];
  // Who left no longer shares this month's costs, and is left out of the balances in every period.
  const current = data ? sharingDriverIds(curKey, drivers, data.splits).ids : [];
  const employees = drivers.filter((d) => current.includes(d.id));
  const costMonth = mode === "month" ? monthKey : editMonth;
  const c = view?.company;
  const margin = c && c.totalRevenue > 0 ? (c.result / c.totalRevenue) * 100 : 0;
  const loading = isLoading || apexLoading;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Financieel overzicht</h1>
            <p className="text-muted-foreground"><span className="inline-block first-letter:uppercase">{label}</span> · taxi en APEX samen · alle bedragen excl. BTW</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {([["month", "Maand"], ["year", "Jaar"], ["range", "Periode"], ["total", "Totaal"]] as const).map(([v, l]) => (
                <Button key={v} size="sm" variant={mode === v ? "default" : "outline"} onClick={() => setMode(v)}>{l}</Button>
              ))}
            </div>
            {(mode === "month" || mode === "year") && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => step(-1)} aria-label="Vorige"><ChevronLeft className="h-4 w-4" /></Button>
                {mode === "month" ? <MonthSelect label="Maand" value={monthKey} onChange={setMonthKey} options={monthOptions} /> : <span className="font-medium tabular-nums">{year}</span>}
                <Button variant="outline" size="icon" onClick={() => step(1)} disabled={mode === "year" && year >= now.getFullYear()} aria-label="Volgende"><ChevronRight className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        </div>
        {mode === "range" && (
          <div className="flex flex-wrap items-center gap-2">
            <MonthSelect label="Van" value={rangeFrom} onChange={setRangeFrom} options={monthOptions} />
            <span className="text-muted-foreground text-sm">t.e.m.</span>
            <MonthSelect label="Tot en met" value={rangeTo} onChange={setRangeTo} options={monthOptions} />
            {quick.map(([l, a, b]) => (
              <Button key={l} size="sm" variant={rangeFrom === a && rangeTo === b ? "default" : "outline"} className="h-7 text-xs" onClick={() => { setRangeFrom(a); setRangeTo(b); }}>{l}</Button>
            ))}
          </div>
        )}

        {(isError && !data) || (apexError && !apexRows) ? (
          <Warning>De cijfers konden niet volledig geladen worden, dus het totaal kan niet correct getoond worden. Vernieuw de pagina.</Warning>
        ) : loading || !c ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        ) : (<>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Tile label="Totale omzet" value={eur(c.totalRevenue)} sub={`Taxi ${eur(c.taxiRevenue)} · APEX ${eur(c.apexRevenue)}`} />
            <Tile label="Totale kosten" value={eur(c.cost)} />
            <Tile label="Resultaat" value={eur(c.result)} tone={c.result >= 0 ? "pos" : "neg"} sub={`Zonder APEX ${eur(c.taxiRevenue - c.cost)}`} />
            <Tile label="Marge" value={`${margin.toFixed(1).replace(".", ",")} %`} tone={margin >= 0 ? "pos" : "neg"} />
          </div>
          {c.monthsWithoutCosts.length > 0 && (
            <Warning>
              Nog geen kosten ingevuld voor {c.monthsWithoutCosts.map(shortLabel).join(", ")}. Het resultaat klopt daar pas als de kosten erin staan.{" "}
              <button type="button" className="underline" onClick={() => { setEditMonth(c.monthsWithoutCosts[0]); setTab("kosten"); }}>Kosten invullen</button>
            </Warning>
          )}
          {view.range.monthsWithoutSplit.length > 0 && (
            <Warning>Geen verdeelsleutel voor {view.range.monthsWithoutSplit.map(shortLabel).join(", ")}. De kosten worden daar over alle chauffeurs verdeeld.</Warning>
          )}
        </>)}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full sm:w-fit justify-start overflow-x-auto">
            {TABS.map(([v, l]) => <TabsTrigger key={v} value={v} className="shrink-0 px-2 sm:px-3">{l}</TabsTrigger>)}
          </TabsList>
          {!loading && view && (<>
            <TabsContent value="overzicht" className="space-y-6 mt-4">
              <EmployeeBalances drivers={employees} fromKey={fromKey} toKey={toKey} label={label} onDetails={() => setTab("saldo")} />
              <OverviewTab sel={view.company} activities={view.activities} trend={view.months} label={label} />
            </TabsContent>
            <TabsContent value="apex" className="space-y-6 mt-4"><ApexTab sel={view.company} rows={view.apexRows} fromKey={fromKey} toKey={toKey} label={label} drivers={drivers} /></TabsContent>
          </>)}
          <TabsContent value="dag" className="space-y-6 mt-4">
            {mode !== "month" && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Toon maand</span>
                <MonthSelect label="Toon maand" value={editMonth} onChange={setEditMonth} options={monthOptions} />
              </div>
            )}
            <RevenueDiary monthKey={costMonth} />
          </TabsContent>
          {/* Stay mounted, so that switching tabs does not drop what was typed. */}
          <TabsContent value="kosten" forceMount className="space-y-6 mt-4 data-[state=inactive]:hidden">
            {mode !== "month" && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Bewerk maand</span>
                <MonthSelect label="Bewerk maand" value={editMonth} onChange={setEditMonth} options={monthOptions} />
              </div>
            )}
            <MonthlyCostsCard monthDate={`${costMonth}-01`} prevMonthDate={`${shiftKey(costMonth, -1)}-01`} label={monthLabel(costMonth)} drivers={drivers} />
            <CostSplitCard drivers={drivers} />
          </TabsContent>
          <TabsContent value="saldo" forceMount className="space-y-6 mt-4 data-[state=inactive]:hidden">
            <BalanceCard drivers={drivers} />
            <CurrentAccountCard drivers={drivers} />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
