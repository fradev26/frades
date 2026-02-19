import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessInvoices } from "@/hooks/useBusinessInvoices";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Download, FileText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { format, type Locale as DateFnsLocale } from "date-fns";
import { nl, fr, de, enUS } from "date-fns/locale";
import { toast } from "@/hooks/use-toast";

const localeMap: Record<string, DateFnsLocale> = { nl, fr, de, en: enUS };

export default function BusinessInvoices() {
  const { currentPeriod, invoices, isLoading, preference, periodStart, periodEnd, updatePreference } = useBusinessInvoices();
  const { isPremium } = useCorporatePremium();
  const { t, i18n } = useTranslation("business");
  const dateFnsLocale = localeMap[i18n.language] || enUS;

  const isWeekly = preference === "weekly";

  const handleToggle = (checked: boolean) => {
    const newPref = checked ? "weekly" : "monthly";
    updatePreference.mutate(newPref, {
      onSuccess: () => {
        toast({ title: t(`invoices.${newPref}Saved`) });
      },
    });
  };

  const periodLabel = isWeekly
    ? `${format(periodStart, "d MMM", { locale: dateFnsLocale })} – ${format(periodEnd, "d MMM yyyy", { locale: dateFnsLocale })}`
    : format(periodStart, "MMMM yyyy", { locale: dateFnsLocale });

  const rideTypes = [
    { key: "standard", label: t("invoices.cityRides"), count: currentPeriod.byType.standard },
    { key: "airport", label: t("invoices.airport"), count: currentPeriod.byType.airport },
    { key: "executive_half", label: t("invoices.halfDay"), count: currentPeriod.byType.executive_half },
    { key: "executive_full", label: t("invoices.fullDay"), count: currentPeriod.byType.executive_full },
  ].filter(rt => rt.count > 0);

  return (
    <BusinessLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight">{t("invoices.title")}</h1>
          <div className="flex items-center gap-3">
            <Label htmlFor="freq-toggle" className="text-sm text-muted-foreground">
              {t("invoices.monthly")}
            </Label>
            <Switch
              id="freq-toggle"
              checked={isWeekly}
              onCheckedChange={handleToggle}
              disabled={updatePreference.isPending}
            />
            <Label htmlFor="freq-toggle" className="text-sm text-muted-foreground">
              {t("invoices.weekly")}
            </Label>
          </div>
        </div>

        {/* Current period summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">{t("invoices.currentPeriod")} · {periodLabel}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="space-y-1">
                <div className="text-4xl font-bold">€{currentPeriod.total.toFixed(2)}</div>
                <p className="text-sm text-muted-foreground">
                  {t("invoices.ridesThisPeriod", { count: currentPeriod.count })}
                </p>
                {isPremium && currentPeriod.totalDiscount > 0 && (
                  <div className="flex items-center gap-2 text-primary text-sm">
                    <Crown className="h-4 w-4" />
                    {t("invoices.premiumSaved", { amount: currentPeriod.totalDiscount.toFixed(2) })}
                  </div>
                )}
              </div>
              {rideTypes.length > 0 && (
                <div className="flex flex-wrap gap-2 sm:ml-auto">
                  {rideTypes.map(rt => (
                    <Badge key={rt.key} variant="secondary" className="text-xs">
                      {rt.label}: {rt.count}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Invoice table */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">{t("invoices.previousInvoices")}</h2>
          {invoices.length > 0 ? (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("invoices.invoiceNumber")}</TableHead>
                      <TableHead>{t("invoices.period")}</TableHead>
                      <TableHead className="text-right">{t("invoices.amount")}</TableHead>
                      <TableHead>{t("invoices.statusLabel")}</TableHead>
                      <TableHead className="text-right">{t("invoices.download")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map(inv => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-medium">{inv.invoice_number}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {format(new Date(inv.period_start), "MMM yyyy", { locale: dateFnsLocale })}
                        </TableCell>
                        <TableCell className="text-right font-medium">€{inv.total_amount}</TableCell>
                        <TableCell>
                          <Badge variant={inv.status === "paid" ? "default" : inv.status === "overdue" ? "destructive" : "outline"}>
                            {inv.status === "paid" ? t("invoices.paid") : inv.status === "overdue" ? t("invoices.overdue") : t("invoices.pendingStatus")}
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
          ) : (
            <Card>
              <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
                <FileText className="h-10 w-10 text-muted-foreground/50" />
                <p className="text-muted-foreground">{t("invoices.noInvoices")}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </BusinessLayout>
  );
}
