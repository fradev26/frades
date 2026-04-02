import { AdminLayout } from "@/components/admin/AdminLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { useState } from "react";
import { FileText, CheckCircle, AlertTriangle, Clock, Download, RefreshCw, Search } from "lucide-react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";

type InvoiceStatus = "pending" | "paid" | "overdue";

export default function AdminInvoices() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["admin-invoices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, profiles:user_id(full_name, company_name, email)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: InvoiceStatus }) => {
      const { error } = await supabase
        .from("invoices")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-invoices"] });
      toast.success("Factuurstatus bijgewerkt");
    },
    onError: () => toast.error("Fout bij bijwerken"),
  });

  const generateInvoices = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("generate-monthly-invoices", {
        body: {},
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin-invoices"] });
      const count = data?.invoices?.length ?? 0;
      toast.success(`${count} facturen gegenereerd`);
    },
    onError: () => toast.error("Fout bij genereren facturen"),
  });

  const filtered = invoices.filter((inv: any) => {
    if (statusFilter !== "all" && inv.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const profile = inv.profiles as any;
      const name = (profile?.company_name || profile?.full_name || "").toLowerCase();
      return name.includes(q) || inv.invoice_number.toLowerCase().includes(q);
    }
    return true;
  });

  const stats = {
    total: invoices.length,
    pending: invoices.filter((i: any) => i.status === "pending").length,
    paid: invoices.filter((i: any) => i.status === "paid").length,
    overdue: invoices.filter((i: any) => i.status === "overdue").length,
    totalAmount: invoices.reduce((s: number, i: any) => s + Number(i.total_amount || 0), 0),
    paidAmount: invoices.filter((i: any) => i.status === "paid").reduce((s: number, i: any) => s + Number(i.total_amount || 0), 0),
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid": return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"><CheckCircle className="w-3 h-3 mr-1" />Betaald</Badge>;
      case "overdue": return <Badge variant="destructive"><AlertTriangle className="w-3 h-3 mr-1" />Vervallen</Badge>;
      default: return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />In afwachting</Badge>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Facturatie</h1>
            <p className="text-muted-foreground">Beheer alle zakelijke facturen</p>
          </div>
          <Button onClick={() => generateInvoices.mutate()} disabled={generateInvoices.isPending}>
            <RefreshCw className={`w-4 h-4 mr-2 ${generateInvoices.isPending ? "animate-spin" : ""}`} />
            Facturen Genereren
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-muted-foreground">Totaal</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-muted-foreground">Openstaand</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-muted-foreground">Betaald</p>
              <p className="text-2xl font-bold text-green-600">€{stats.paidAmount.toFixed(0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-muted-foreground">Vervallen</p>
              <p className="text-2xl font-bold text-destructive">{stats.overdue}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Zoek op klant of factuurnr..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle</SelectItem>
              <SelectItem value="pending">In afwachting</SelectItem>
              <SelectItem value="paid">Betaald</SelectItem>
              <SelectItem value="overdue">Vervallen</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Factuurnr.</TableHead>
                  <TableHead>Klant</TableHead>
                  <TableHead>Periode</TableHead>
                  <TableHead className="text-right">Bedrag</TableHead>
                  <TableHead>Vervaldatum</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Acties</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Laden...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Geen facturen gevonden</TableCell></TableRow>
                ) : filtered.map((inv: any) => {
                  const profile = inv.profiles as any;
                  return (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-sm">{inv.invoice_number}</TableCell>
                      <TableCell>{profile?.company_name || profile?.full_name || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(inv.period_start), "MMM yyyy", { locale: nl })}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        <div>€{Number(inv.total_amount).toFixed(2)}</div>
                        {inv.amount_excl_vat && (
                          <div className="text-xs text-muted-foreground">excl. BTW: €{Number(inv.amount_excl_vat).toFixed(2)}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">{format(new Date(inv.due_date), "dd/MM/yyyy")}</TableCell>
                      <TableCell>{getStatusBadge(inv.status)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {inv.status !== "paid" && (
                            <Button size="sm" variant="ghost" onClick={() => updateStatus.mutate({ id: inv.id, status: "paid" })}>
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            </Button>
                          )}
                          {inv.status === "pending" && (
                            <Button size="sm" variant="ghost" onClick={() => updateStatus.mutate({ id: inv.id, status: "overdue" })}>
                              <AlertTriangle className="w-4 h-4 text-destructive" />
                            </Button>
                          )}
                          {inv.pdf_url && (
                            <Button size="sm" variant="ghost" asChild>
                              <a href={inv.pdf_url} target="_blank" rel="noopener noreferrer">
                                <Download className="w-4 h-4" />
                              </a>
                            </Button>
                          )}
                        </div>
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
