import { useState } from "react";
import { useCustomerDiscounts, useCreateDiscount, useToggleDiscount, useDeleteDiscount, CustomerDiscount } from "@/hooks/useCustomerDiscounts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Search } from "lucide-react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface CustomerSearchResult {
  id: string;
  full_name: string | null;
  email: string;
}

export function PricingDiscounts() {
  const { data: discounts, isLoading } = useCustomerDiscounts();
  const createDiscount = useCreateDiscount();
  const toggleDiscount = useToggleDiscount();
  const deleteDiscount = useDeleteDiscount();
  const { user } = useAuth();

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CustomerSearchResult[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSearchResult | null>(null);
  const [discountType, setDiscountType] = useState<"percentage" | "fixed_amount">("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [reason, setReason] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [maxUses, setMaxUses] = useState("");

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
      .limit(10);
    setSearchResults((data || []) as CustomerSearchResult[]);
  };

  const handleCreate = () => {
    if (!selectedCustomer || !discountValue) return;
    createDiscount.mutate(
      {
        customer_id: selectedCustomer.id,
        discount_type: discountType,
        discount_value: parseFloat(discountValue),
        reason: reason || undefined,
        valid_until: validUntil || null,
        max_uses: maxUses ? parseInt(maxUses) : null,
        created_by: user?.id,
      },
      {
        onSuccess: () => {
          setOpen(false);
          resetForm();
        },
      }
    );
  };

  const resetForm = () => {
    setSelectedCustomer(null);
    setSearchQuery("");
    setSearchResults([]);
    setDiscountType("percentage");
    setDiscountValue("");
    setReason("");
    setValidUntil("");
    setMaxUses("");
  };

  const isExpired = (d: CustomerDiscount) =>
    d.valid_until && new Date(d.valid_until) < new Date();
  const isMaxedOut = (d: CustomerDiscount) =>
    d.max_uses !== null && d.times_used >= d.max_uses;

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Klantenkortingen</CardTitle>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="h-4 w-4" /> Nieuwe korting
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Korting toekennen</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* Customer search */}
              <div className="space-y-2">
                <Label>Klant zoeken</Label>
                {selectedCustomer ? (
                  <div className="flex items-center justify-between bg-secondary p-2 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{selectedCustomer.full_name || "Geen naam"}</p>
                      <p className="text-xs text-muted-foreground">{selectedCustomer.email}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedCustomer(null)}>Wijzig</Button>
                  </div>
                ) : (
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Naam of e-mail..."
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="pl-9"
                    />
                    {searchResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-popover border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        {searchResults.map((r) => (
                          <div
                            key={r.id}
                            className="p-2 hover:bg-muted cursor-pointer"
                            onClick={() => {
                              setSelectedCustomer(r);
                              setSearchResults([]);
                              setSearchQuery("");
                            }}
                          >
                            <p className="text-sm font-medium">{r.full_name || "Geen naam"}</p>
                            <p className="text-xs text-muted-foreground">{r.email}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Type */}
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={discountType} onValueChange={(v) => setDiscountType(v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed_amount">Vast bedrag (€)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Value */}
              <div className="space-y-2">
                <Label>{discountType === "percentage" ? "Percentage" : "Bedrag (€)"}</Label>
                <Input
                  type="number"
                  step={discountType === "percentage" ? "1" : "0.01"}
                  min="0"
                  max={discountType === "percentage" ? "100" : undefined}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === "percentage" ? "bv. 15" : "bv. 10.00"}
                />
              </div>

              {/* Valid until */}
              <div className="space-y-2">
                <Label>Geldig tot (optioneel)</Label>
                <Input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                />
              </div>

              {/* Max uses */}
              <div className="space-y-2">
                <Label>Max gebruik (optioneel)</Label>
                <Input
                  type="number"
                  min="1"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Onbeperkt"
                />
              </div>

              {/* Reason */}
              <div className="space-y-2">
                <Label>Reden (intern)</Label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="bv. Loyaliteitskorting"
                />
              </div>

              <Button
                className="w-full"
                onClick={handleCreate}
                disabled={!selectedCustomer || !discountValue || createDiscount.isPending}
              >
                {createDiscount.isPending ? "Bezig..." : "Korting aanmaken"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {!discounts || discounts.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            Nog geen kortingen toegekend
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Klant</TableHead>
                  <TableHead>Korting</TableHead>
                  <TableHead>Geldig tot</TableHead>
                  <TableHead>Gebruik</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reden</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {discounts.map((d) => (
                  <TableRow key={d.id} className={(!d.is_active || isExpired(d) || isMaxedOut(d)) ? "opacity-50" : ""}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{d.customer_name || "Onbekend"}</p>
                        <p className="text-xs text-muted-foreground">{d.customer_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {d.discount_type === "percentage"
                          ? `${d.discount_value}%`
                          : `€${Number(d.discount_value).toFixed(2)}`}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {d.valid_until
                        ? format(new Date(d.valid_until), "dd MMM yyyy", { locale: nl })
                        : "Permanent"}
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {d.times_used}{d.max_uses !== null ? ` / ${d.max_uses}` : ""}
                    </TableCell>
                    <TableCell>
                      {isExpired(d) ? (
                        <Badge variant="outline" className="text-muted-foreground">Verlopen</Badge>
                      ) : isMaxedOut(d) ? (
                        <Badge variant="outline" className="text-muted-foreground">Max bereikt</Badge>
                      ) : (
                        <Switch
                          checked={d.is_active}
                          onCheckedChange={(checked) =>
                            toggleDiscount.mutate({ id: d.id, is_active: checked })
                          }
                        />
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-32 truncate">
                      {d.reason || "—"}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteDiscount.mutate(d.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
