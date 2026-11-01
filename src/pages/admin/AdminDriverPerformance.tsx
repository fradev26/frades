import { AdminLayout } from "@/components/admin/AdminLayout";
import { useDriverLeaderboard, Period, SortBy } from "@/hooks/useDriverLeaderboard";
import { useDriverUtilization, calculateUtilizationSummary, getDriverSummaries } from "@/hooks/useDriverUtilization";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import StatsCard from "@/components/admin/StatsCard";
import { useState, useMemo } from "react";
import { Star, TrendingUp, Car, Clock, Euro, Gauge, Trophy, CalendarDays } from "lucide-react";
import { getOperationalMonthRange } from "@/lib/operationalTime";

const fmt = (v: number) =>
  new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(v);

const getInitials = (name: string) =>
  name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

const getRank = (i: number) => (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`);

const statusLabel: Record<string, string> = { online: "Online", on_ride: "Op rit", break: "Pauze", offline: "Offline" };
const statusDot: Record<string, string> = { online: "bg-emerald-500", on_ride: "bg-blue-500", break: "bg-amber-500", offline: "bg-gray-400" };
const statusBadge: Record<string, string> = {
  online: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  on_ride: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  break: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  offline: "bg-muted text-muted-foreground",
};

export default function AdminDriverPerformance() {
  const [sortBy, setSortBy] = useState<SortBy>("revenue");
  const [period, setPeriod] = useState<Period>("month");
  const [selectedMonth, setSelectedMonth] = useState<string>(""); // "YYYY-M"

  // Laatste 24 maanden, nieuwste eerst (nl-BE labels)
  const monthOptions = useMemo(() => {
    const now = new Date();
    const options: { value: string; label: string }[] = [];
    for (let i = 0; i < 24; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${d.getFullYear()}-${d.getMonth()}`;
      if (options.some((o) => o.value === value)) continue;
      options.push({
        value,
        label: new Intl.DateTimeFormat("nl-BE", { month: "long", year: "numeric" }).format(d),
      });
    }
    return options;
  }, []);

  const monthRange = useMemo(() => {
    if (!selectedMonth) return undefined;
    const [y, m] = selectedMonth.split("-").map(Number);
    return getOperationalMonthRange(y, m);
  }, [selectedMonth]);

  const effectivePeriod: Period = selectedMonth ? "custom" : period;

  const { data: drivers = [], isLoading } = useDriverLeaderboard(
    sortBy,
    effectivePeriod,
    monthRange?.start,
    monthRange?.end,
  );
  const { data: utilEntries = [] } = useDriverUtilization();

  const driverSummaries = useMemo(() => getDriverSummaries(utilEntries), [utilEntries]);
  const utilMap = useMemo(() => new Map(driverSummaries.map((s) => [s.driverId, s.summary])), [driverSummaries]);
  const globalUtil = useMemo(() => calculateUtilizationSummary(utilEntries), [utilEntries]);

  // KPI calculations
  const totalRevenue = drivers.reduce((s, d) => s + d.totalRevenue, 0);
  const totalFrades = drivers.reduce((s, d) => s + d.fradesRevenue, 0);
  const totalUber = drivers.reduce((s, d) => s + d.uberRevenue, 0);
  const totalExternal = drivers.reduce((s, d) => s + d.externalRevenue, 0);
  const totalRides = drivers.reduce((s, d) => s + d.totalRides, 0);
  const avgRating = drivers.length > 0 ? drivers.reduce((s, d) => s + d.rating, 0) / drivers.length : 0;
  const totalHours = drivers.reduce((s, d) => s + d.hoursWorked, 0);
  const avgPerHour = totalHours > 0 ? totalRevenue / totalHours : 0;

  const maxRevenue = Math.max(...drivers.map((d) => d.totalRevenue), 1);

  // Rating distribution
  const ratingBuckets = useMemo(() => {
    const b = [
      { label: "4.5+", count: 0, color: "bg-emerald-500" },
      { label: "4.0–4.5", count: 0, color: "bg-green-400" },
      { label: "3.5–4.0", count: 0, color: "bg-amber-400" },
      { label: "<3.5", count: 0, color: "bg-red-400" },
    ];
    for (const d of drivers) {
      if (d.rating >= 4.5) b[0].count++;
      else if (d.rating >= 4.0) b[1].count++;
      else if (d.rating >= 3.5) b[2].count++;
      else b[3].count++;
    }
    return b;
  }, [drivers]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Chauffeur Prestaties</h1>
            <p className="text-muted-foreground">KPI's, rankings en bezettingsgraad per chauffeur · bedragen excl. 6% btw</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Select
              value={selectedMonth || undefined}
              onValueChange={(v) => {
                setSelectedMonth(v);
                setPeriod("custom");
              }}
            >
              <SelectTrigger className="w-44">
                <CalendarDays className="h-4 w-4 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Kies maand" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {monthOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={selectedMonth ? "custom" : period}
              onValueChange={(v) => {
                setPeriod(v as Period);
                if (v !== "custom") setSelectedMonth("");
              }}
            >
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Deze week</SelectItem>
                <SelectItem value="month">Deze maand</SelectItem>
                <SelectItem value="lastMonth">Vorige maand</SelectItem>
                <SelectItem value="custom" disabled>Per maand</SelectItem>
                <SelectItem value="all">Alles</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="revenue">Omzet</SelectItem>
                <SelectItem value="rides">Ritten</SelectItem>
                <SelectItem value="rating">Rating</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatsCard
            icon={Euro}
            label="Totaal Omzet"
            value={fmt(totalRevenue)}
            change={`Frades ${fmt(totalFrades)} · Uber ${fmt(totalUber)} · Extern ${fmt(totalExternal)}`}
            changeType="neutral"
          />
          <StatsCard icon={Car} label="Totaal Ritten" value={totalRides} />
          <StatsCard icon={Star} label="Gem. Rating" value={avgRating.toFixed(1)} statusColor={avgRating >= 4.5 ? "green" : avgRating >= 4 ? "orange" : "red"} />
          <StatsCard icon={Clock} label="Gem. €/uur" value={fmt(avgPerHour)} />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />Omzetverdeling per Chauffeur
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {drivers.slice(0, 8).map((d) => {
                const total = d.totalRevenue || 1;
                const fradesPercentage = (d.fradesRevenue / total) * 100;
                const uberPercentage = (d.uberRevenue / total) * 100;
                const externalPercentage = (d.externalRevenue / total) * 100;
                return (
                  <div key={d.id} className="flex items-center gap-2">
                    <span className="text-xs w-20 truncate text-muted-foreground">{d.name.split(" ")[0]}</span>
                    <div className="flex-1 h-4 bg-muted rounded-full overflow-hidden flex">
                      <div className="bg-primary h-full transition-all" style={{ width: `${fradesPercentage}%` }} />
                      <div className="bg-muted-foreground h-full transition-all" style={{ width: `${uberPercentage}%` }} />
                      <div className="bg-success h-full transition-all" style={{ width: `${externalPercentage}%` }} />
                    </div>
                    <span className="text-xs w-16 text-right font-medium">{fmt(d.totalRevenue)}</span>
                  </div>
                );
              })}
              <div className="flex gap-4 pt-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />Frades</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-muted-foreground inline-block" />Uber</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-success inline-block" />Extern</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" />Rating Verdeling
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {ratingBuckets.map((b) => (
                <div key={b.label} className="flex items-center gap-3">
                  <span className="text-xs w-16 text-muted-foreground">{b.label}</span>
                  <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                    <div className={`${b.color} h-full rounded-full transition-all`} style={{ width: `${drivers.length ? (b.count / drivers.length) * 100 : 0}%` }} />
                  </div>
                  <span className="text-xs w-8 text-right font-semibold">{b.count}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-5 w-5 text-amber-500" />Chauffeur Ranking
            </CardTitle>
            <CardDescription>Gerangschikt op {sortBy === "revenue" ? "omzet" : sortBy === "rides" ? "ritten" : "rating"}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Chauffeur</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Ritten</TableHead>
                  <TableHead>Frades</TableHead>
                  <TableHead>Uber</TableHead>
                  <TableHead>Extern</TableHead>
                  <TableHead>Totaal</TableHead>
                  <TableHead>€/uur</TableHead>
                  <TableHead>Bezetting</TableHead>
                  <TableHead className="w-28">Prestatie</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">Laden...</TableCell></TableRow>
                ) : drivers.length === 0 ? (
                  <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">Geen data</TableCell></TableRow>
                ) : drivers.map((d, i) => {
                  const util = utilMap.get(d.id);
                  return (
                    <TableRow key={d.id} className="hover:bg-muted/50">
                      <TableCell className="font-bold text-center">{getRank(i)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <Avatar className="h-7 w-7">
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{getInitials(d.name)}</AvatarFallback>
                            </Avatar>
                            <span className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-background ${statusDot[d.status] || statusDot.offline}`} />
                          </div>
                          <span className="font-medium text-sm">{d.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusBadge[d.status] || statusBadge.offline} variant="outline">
                          {statusLabel[d.status] || "Offline"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {d.rating.toFixed(1)}
                        </div>
                      </TableCell>
                      <TableCell>{d.totalRides}</TableCell>
                      <TableCell>{fmt(d.fradesRevenue)}</TableCell>
                      <TableCell>{fmt(d.uberRevenue)}</TableCell>
                      <TableCell>{fmt(d.externalRevenue)}</TableCell>
                      <TableCell className="font-semibold">{fmt(d.totalRevenue)}</TableCell>
                      <TableCell>{d.revenuePerHour > 0 ? fmt(d.revenuePerHour) : "—"}</TableCell>
                      <TableCell>
                        {util ? (
                          <div className="flex items-center gap-1.5">
                            <Progress value={util.avgUtilization} className="h-1.5 w-12" />
                            <span className="text-xs">{util.avgUtilization.toFixed(0)}%</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Progress value={(d.totalRevenue / maxRevenue) * 100} className="h-2" />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
