import { AdminLayout } from "@/components/admin/AdminLayout";
import { useDriverLeaderboard, Period, SortBy } from "@/hooks/useDriverLeaderboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useState } from "react";
import { Star, TrendingUp, Car, Clock, Euro } from "lucide-react";

export default function AdminDriverPerformance() {
  const [sortBy, setSortBy] = useState<SortBy>("revenue");
  const [period, setPeriod] = useState<Period>("month");
  const { data: drivers = [], isLoading } = useDriverLeaderboard(sortBy, period);

  const topDriver = drivers[0];
  const avgRevenue = drivers.length > 0 ? drivers.reduce((s, d) => s + d.totalRevenue, 0) / drivers.length : 0;
  const avgRating = drivers.length > 0 ? drivers.reduce((s, d) => s + d.rating, 0) / drivers.length : 0;
  const totalRides = drivers.reduce((s, d) => s + d.totalRides, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "on_ride": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "break": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const maxRevenue = Math.max(...drivers.map(d => d.totalRevenue), 1);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Chauffeur Prestaties</h1>
          <p className="text-muted-foreground">KPI's en rankings per chauffeur</p>
        </div>

        {/* KPI Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Euro className="w-4 h-4" />Gem. Omzet
              </div>
              <p className="text-2xl font-bold">€{avgRevenue.toFixed(0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Star className="w-4 h-4" />Gem. Rating
              </div>
              <p className="text-2xl font-bold">{avgRating.toFixed(1)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Car className="w-4 h-4" />Totaal Ritten
              </div>
              <p className="text-2xl font-bold">{totalRides}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <TrendingUp className="w-4 h-4" />Top Performer
              </div>
              <p className="text-2xl font-bold truncate">{topDriver?.name || "—"}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex gap-3">
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Deze maand</SelectItem>
              <SelectItem value="lastMonth">Vorige maand</SelectItem>
              <SelectItem value="all">Alles</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="revenue">Sorteer: Omzet</SelectItem>
              <SelectItem value="rides">Sorteer: Ritten</SelectItem>
              <SelectItem value="rating">Sorteer: Rating</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Performance Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Chauffeur</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Ritten</TableHead>
                  <TableHead>FRADES Omzet</TableHead>
                  <TableHead>Extern Omzet</TableHead>
                  <TableHead>Totaal</TableHead>
                  <TableHead>€/uur</TableHead>
                  <TableHead className="w-40">Prestatie</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Laden...</TableCell></TableRow>
                ) : drivers.length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Geen data</TableCell></TableRow>
                ) : drivers.map((d, i) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-bold text-muted-foreground">{i + 1}</TableCell>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(d.status)} variant="outline">
                        {d.status === "online" ? "Online" : d.status === "on_ride" ? "Op rit" : d.status === "break" ? "Pauze" : "Offline"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                        {d.rating.toFixed(1)}
                      </div>
                    </TableCell>
                    <TableCell>{d.totalRides}</TableCell>
                    <TableCell>€{d.fradesRevenue.toFixed(0)}</TableCell>
                    <TableCell>€{d.uberRevenue.toFixed(0)}</TableCell>
                    <TableCell className="font-semibold">€{d.totalRevenue.toFixed(0)}</TableCell>
                    <TableCell>€{d.revenuePerHour.toFixed(0)}</TableCell>
                    <TableCell>
                      <Progress value={(d.totalRevenue / maxRevenue) * 100} className="h-2" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
