import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCustomerWithPreferences } from "@/hooks/useCustomersAdmin";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { 
  User, Building2, MapPin, Music, MessageCircle, 
  Car, CreditCard, Wallet, Home, Briefcase, Plane
} from "lucide-react";

interface CustomerDetailModalProps {
  customerId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
};

const CustomerDetailModal = ({ customerId, open, onOpenChange }: CustomerDetailModalProps) => {
  const { data, isLoading } = useCustomerWithPreferences(customerId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {data?.profile?.is_business_account ? (
              <Building2 className="w-5 h-5" />
            ) : (
              <User className="w-5 h-5" />
            )}
            {data?.profile?.full_name || data?.profile?.email || "Klant Details"}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : data ? (
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="w-full">
              <TabsTrigger value="profile" className="flex-1">Profiel</TabsTrigger>
              <TabsTrigger value="preferences" className="flex-1">Voorkeuren</TabsTrigger>
              <TabsTrigger value="rides" className="flex-1">Ritten</TabsTrigger>
              <TabsTrigger value="payments" className="flex-1">Betalingen</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{data.profile.email}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Telefoon</p>
                  <p className="font-medium">{data.profile.phone || "-"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Account type</p>
                  <Badge variant="outline">
                    {data.profile.is_business_account ? "Zakelijk" : "Particulier"}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Lid sinds</p>
                  <p className="font-medium">
                    {format(new Date(data.profile.created_at), "d MMMM yyyy", { locale: nl })}
                  </p>
                </div>
              </div>

              {data.profile.is_business_account && (
                <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                  <h4 className="font-medium">Zakelijke gegevens</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Bedrijfsnaam</p>
                      <p>{data.profile.company_name || "-"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">BTW-nummer</p>
                      <p>{data.profile.company_vat || "-"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Factuurvoorkeur</p>
                      <p>{data.profile.invoice_preference === "monthly" ? "Maandelijks" : "Per rit"}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium mb-2">Betalingsopties</h4>
                <div className="flex gap-2">
                  {data.profile.can_pay_cash && (
                    <Badge className="bg-green-100 text-green-700 border-green-200">
                      Cash toegestaan
                    </Badge>
                  )}
                  <Badge variant="outline">
                    {data.profile.completed_rides_count || 0} ritten voltooid
                  </Badge>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="preferences" className="space-y-4 mt-4">
              {data.preferences ? (
                <>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <MessageCircle className="w-4 h-4" />
                      <h4 className="font-medium">Communicatie</h4>
                    </div>
                    <p className="text-sm">
                      {data.preferences.silent_ride 
                        ? "🔇 Stille rit gewenst" 
                        : data.preferences.driver_communication === "talkative"
                        ? "💬 Praatgraag"
                        : data.preferences.driver_communication === "quiet"
                        ? "🤫 Rustig"
                        : "Geen voorkeur"}
                    </p>
                  </div>

                  {data.preferences.music_genres && data.preferences.music_genres.length > 0 && (
                    <div className="p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Music className="w-4 h-4" />
                        <h4 className="font-medium">Muziekvoorkeuren</h4>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {data.preferences.music_genres.map((genre) => (
                          <Badge key={genre} variant="secondary">{genre}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.preferences.playlist_links && 
                   Array.isArray(data.preferences.playlist_links) && 
                   data.preferences.playlist_links.length > 0 && (
                    <div className="p-4 bg-muted/50 rounded-lg">
                      <h4 className="font-medium mb-2">Playlists</h4>
                      <div className="space-y-2">
                        {(data.preferences.playlist_links as Array<{ platform: string; name: string; url: string }>).map((playlist, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">{playlist.platform}:</span>
                            <a 
                              href={playlist.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              {playlist.name}
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.preferences.favorite_locations && 
                   Array.isArray(data.preferences.favorite_locations) && 
                   data.preferences.favorite_locations.length > 0 && (
                    <div className="p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <MapPin className="w-4 h-4" />
                        <h4 className="font-medium">Favoriete locaties</h4>
                      </div>
                      <div className="space-y-2">
                        {(data.preferences.favorite_locations as Array<{ type: string; name: string; address: string }>).map((loc, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            {loc.type === "home" && <Home className="w-4 h-4 text-muted-foreground" />}
                            {loc.type === "work" && <Briefcase className="w-4 h-4 text-muted-foreground" />}
                            {loc.type === "airport" && <Plane className="w-4 h-4 text-muted-foreground" />}
                            {!["home", "work", "airport"].includes(loc.type) && <MapPin className="w-4 h-4 text-muted-foreground" />}
                            <span className="font-medium">{loc.name}:</span>
                            <span className="text-muted-foreground">{loc.address}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Geen voorkeuren ingesteld
                </div>
              )}
            </TabsContent>

            <TabsContent value="rides" className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Totaal ritten</p>
                  <p className="text-xl font-bold">{data.recentRides.length}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Totaal uitgegeven</p>
                  <p className="text-xl font-bold">
                    {formatCurrency(data.recentRides.reduce((sum, r) => sum + (r.price || 0), 0))}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Laatste rit</p>
                  <p className="text-xl font-bold">
                    {data.recentRides[0] 
                      ? format(new Date(data.recentRides[0].pickup_time), "d MMM", { locale: nl })
                      : "-"}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {data.recentRides.slice(0, 5).map((ride) => (
                  <div key={ride.id} className="flex items-center gap-4 p-3 bg-secondary rounded-lg">
                    <Car className="w-4 h-4 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {ride.pickup_location} → {ride.dropoff_location}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(ride.pickup_time), "d MMM yyyy HH:mm", { locale: nl })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(ride.price || 0)}</p>
                      <Badge 
                        variant="outline" 
                        className={
                          ride.status === "completed" 
                            ? "bg-green-50 text-green-700 border-green-200" 
                            : ride.status === "cancelled"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : ""
                        }
                      >
                        {ride.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="payments" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Wallet className="w-8 h-8 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Wallet saldo</p>
                    <p className="text-xl font-bold">{formatCurrency(data.walletBalance)}</p>
                  </div>
                </div>
              </div>

              <h4 className="font-medium">Recente transacties</h4>
              <div className="space-y-2">
                {data.recentTransactions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Geen transacties
                  </p>
                ) : (
                  data.recentTransactions.map((tx) => (
                    <div key={tx.id} className="flex items-center gap-4 p-3 bg-secondary rounded-lg">
                      <CreditCard className="w-4 h-4 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {tx.type === "topup" ? "Opwaardering" : tx.type === "payment" ? "Betaling" : "Terugbetaling"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(tx.created_at), "d MMM yyyy HH:mm", { locale: nl })}
                        </p>
                      </div>
                      <p className={`font-medium ${tx.type === "topup" ? "text-green-600" : tx.type === "refund" ? "text-green-600" : "text-foreground"}`}>
                        {tx.type === "topup" || tx.type === "refund" ? "+" : "-"}
                        {formatCurrency(Math.abs(tx.amount))}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

export default CustomerDetailModal;
