import { useState } from "react";
import { Search, Building2, User, Eye, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCustomersAdmin, useDeleteCustomer, CustomerWithStats } from "@/hooks/useCustomersAdmin";
import CustomerDetailModal from "./CustomerDetailModal";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
};

const CustomerTable = () => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "private" | "business">("all");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerWithStats | null>(null);

  const { data: customers, isLoading } = useCustomersAdmin({
    search: search || undefined,
    isBusinessAccount: filter === "business" ? true : filter === "private" ? false : undefined,
  });
  const deleteCustomer = useDeleteCustomer();

  const filteredCustomers = customers || [];

  const stats = {
    total: filteredCustomers.length,
    private: filteredCustomers.filter(c => !c.is_business_account).length,
    business: filteredCustomers.filter(c => c.is_business_account).length,
    totalWallet: filteredCustomers.reduce((sum, c) => sum + c.walletBalance, 0),
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteCustomer.mutate(deleteTarget.id, {
        onSettled: () => setDeleteTarget(null),
      });
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle>Klanten</CardTitle>
            <div className="flex gap-2">
              <Button
                variant={filter === "all" ? "taxi" : "outline"}
                size="sm"
                onClick={() => setFilter("all")}
              >
                Alle
              </Button>
              <Button
                variant={filter === "private" ? "taxi" : "outline"}
                size="sm"
                onClick={() => setFilter("private")}
              >
                <User className="w-4 h-4 mr-1" />
                Particulier
              </Button>
              <Button
                variant={filter === "business" ? "taxi" : "outline"}
                size="sm"
                onClick={() => setFilter("business")}
              >
                <Building2 className="w-4 h-4 mr-1" />
                Zakelijk
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm text-muted-foreground">Totaal</p>
              <p className="text-xl font-bold">{stats.total}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Particulier</p>
              <p className="text-xl font-bold">{stats.private}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Zakelijk</p>
              <p className="text-xl font-bold">{stats.business}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Wallet Totaal</p>
              <p className="text-xl font-bold">{formatCurrency(stats.totalWallet)}</p>
            </div>
          </div>

          {/* Search */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Zoek op naam, email of telefoon..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Customer List */}
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Geen klanten gevonden
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCustomers.map((customer) => (
                <CustomerRow
                  key={customer.id}
                  customer={customer}
                  onView={() => setSelectedCustomerId(customer.id)}
                  onDelete={() => setDeleteTarget(customer)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <CustomerDetailModal
        customerId={selectedCustomerId}
        open={!!selectedCustomerId}
        onOpenChange={(open) => !open && setSelectedCustomerId(null)}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Klant verwijderen?</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je <strong>{deleteTarget?.full_name || deleteTarget?.email}</strong> wilt verwijderen?
              Dit verwijdert het account, profiel, wallet en alle gerelateerde data permanent. Bestaande ritten worden geanonimiseerd.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCustomer.isPending}>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteCustomer.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteCustomer.isPending ? "Verwijderen..." : "Verwijderen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

interface CustomerRowProps {
  customer: CustomerWithStats;
  onView: () => void;
  onDelete: () => void;
}

const CustomerRow = ({ customer, onView, onDelete }: CustomerRowProps) => {
  return (
    <div className="flex items-center gap-4 p-4 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
        {customer.is_business_account ? (
          <Building2 className="w-5 h-5 text-primary" />
        ) : (
          <User className="w-5 h-5 text-primary" />
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="font-medium text-foreground truncate">
            {customer.full_name || customer.email}
          </p>
          <Badge variant="outline" className="text-xs">
            {customer.is_business_account ? "Zakelijk" : "Particulier"}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground truncate">
          {customer.email} {customer.phone && `• ${customer.phone}`}
        </p>
      </div>

      <div className="text-right hidden md:block">
        <p className="font-medium">{customer.rideCount} ritten</p>
        <p className="text-sm text-muted-foreground">
          LTV: {formatCurrency(customer.totalSpent)}
        </p>
      </div>

      <div className="text-right hidden lg:block">
        <p className="text-sm">Wallet</p>
        <p className="font-medium text-primary">
          {formatCurrency(customer.walletBalance)}
        </p>
      </div>

      <div className="flex gap-1">
        <Button variant="ghost" size="icon" onClick={onView}>
          <Eye className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onDelete} className="text-destructive hover:text-destructive hover:bg-destructive/10">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export default CustomerTable;