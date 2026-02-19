import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessInvoices } from "@/hooks/useBusinessInvoices";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Crown, Car, Plane, Briefcase, Download, ExternalLink } from "lucide-react";

export default function BusinessInvoices() {
  const { currentMonth, invoices, isLoading } = useBusinessInvoices();
  const { isPremium } = useCorporatePremium();

  return (
    <BusinessLayout>
      <div className="max-w-3xl space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Facturatie</h1>

        {/* Current month summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lopende maand</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-bold">€{currentMonth.total.toFixed(2)}</div>
            <p className="text-sm text-muted-foreground">{currentMonth.count} ritten deze maand</p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
              <div className="flex items-center gap-2 text-sm">
                <Car className="h-4 w-4 text-muted-foreground" />
                <span>{currentMonth.byType.standard} stadsritten</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Plane className="h-4 w-4 text-muted-foreground" />
                <span>{currentMonth.byType.airport} luchthaven</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <span>{currentMonth.byType.executive_half} halve dag</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <span>{currentMonth.byType.executive_full} volledige dag</span>
              </div>
            </div>

            {isPremium && currentMonth.totalDiscount > 0 && (
              <div className="flex items-center gap-2 text-primary text-sm pt-2">
                <Crown className="h-4 w-4" />
                Corporate Premium bespaard: €{currentMonth.totalDiscount.toFixed(2)}
              </div>
            )}

            <p className="text-xs text-muted-foreground pt-2">Gefactureerd op de laatste werkdag van de maand</p>
          </CardContent>
        </Card>

        {/* Historical invoices */}
        {invoices.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Eerdere facturen</h2>
            {invoices.map(inv => (
              <Card key={inv.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{inv.invoice_number}</p>
                    <p className="text-sm text-muted-foreground">
                      €{inv.total_amount} · {new Date(inv.period_start).toLocaleDateString("nl-BE", { month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={inv.status === "paid" ? "default" : inv.status === "overdue" ? "destructive" : "outline"}>
                      {inv.status === "paid" ? "Betaald" : inv.status === "overdue" ? "Vervallen" : "In afwachting"}
                    </Badge>
                    {inv.pdf_url && (
                      <Button size="sm" variant="ghost" asChild>
                        <a href={inv.pdf_url} target="_blank" rel="noopener noreferrer">
                          <Download className="w-4 h-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </BusinessLayout>
  );
}
