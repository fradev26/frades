import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessInvoices } from "@/hooks/useBusinessInvoices";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Car, Plane, Briefcase, Download } from "lucide-react";

export default function BusinessInvoices() {
  const { currentMonth, invoices, isLoading } = useBusinessInvoices();
  const { isPremium } = useCorporatePremium();

  return (
    <BusinessLayout>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Facturatie</h1>

        {/* Current month summary - 2 column layout */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lopende maand</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="text-4xl font-bold">€{currentMonth.total.toFixed(2)}</div>
                <p className="text-sm text-muted-foreground">{currentMonth.count} ritten deze maand</p>
                {isPremium && currentMonth.totalDiscount > 0 && (
                  <div className="flex items-center gap-2 text-primary text-sm">
                    <Crown className="h-4 w-4" />
                    Corporate Premium bespaard: €{currentMonth.totalDiscount.toFixed(2)}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">Gefactureerd op de laatste werkdag van de maand</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Card className="bg-secondary/50">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Car className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-2xl font-bold">{currentMonth.byType.standard}</p>
                      <p className="text-xs text-muted-foreground">Stadsritten</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-secondary/50">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Plane className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-2xl font-bold">{currentMonth.byType.airport}</p>
                      <p className="text-xs text-muted-foreground">Luchthaven</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-secondary/50">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Briefcase className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-2xl font-bold">{currentMonth.byType.executive_half}</p>
                      <p className="text-xs text-muted-foreground">Halve dag</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-secondary/50">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Briefcase className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-2xl font-bold">{currentMonth.byType.executive_full}</p>
                      <p className="text-xs text-muted-foreground">Volledige dag</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Historical invoices as table */}
        {invoices.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Eerdere facturen</h2>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Factuurnummer</TableHead>
                      <TableHead>Periode</TableHead>
                      <TableHead className="text-right">Bedrag</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Download</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map(inv => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-medium">{inv.invoice_number}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(inv.period_start).toLocaleDateString("nl-BE", { month: "long", year: "numeric" })}
                        </TableCell>
                        <TableCell className="text-right font-medium">€{inv.total_amount}</TableCell>
                        <TableCell>
                          <Badge variant={inv.status === "paid" ? "default" : inv.status === "overdue" ? "destructive" : "outline"}>
                            {inv.status === "paid" ? "Betaald" : inv.status === "overdue" ? "Vervallen" : "In afwachting"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {inv.pdf_url && (
                            <Button size="sm" variant="ghost" asChild>
                              <a href={inv.pdf_url} target="_blank" rel="noopener noreferrer">
                                <Download className="w-4 h-4" />
                              </a>
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </BusinessLayout>
  );
}
