import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePricingConfig, useUpdatePricingConfig } from "@/hooks/usePricing";

export default function AdminPricing() {
  const { data: pricing, isLoading } = usePricingConfig();
  const updatePricing = useUpdatePricingConfig();

  const handlePricingChange = (field: string, value: number) => {
    if (!pricing) return;
    updatePricing.mutate({ id: pricing.id, [field]: value });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Prijzen</h1>
          <p className="text-muted-foreground">Configureer tarieven en toeslagen</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Prijsconfiguratie</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : pricing ? (
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-medium">Basistarieven</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <span className="text-muted-foreground">Startprijs</span>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          step="0.01" 
                          value={pricing.base_price} 
                          onChange={(e) => handlePricingChange("base_price", parseFloat(e.target.value))} 
                          className="w-24 text-right" 
                        />
                        <span className="text-muted-foreground">€</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <span className="text-muted-foreground">Prijs per km</span>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          step="0.01" 
                          value={pricing.price_per_km} 
                          onChange={(e) => handlePricingChange("price_per_km", parseFloat(e.target.value))} 
                          className="w-24 text-right" 
                        />
                        <span className="text-muted-foreground">€</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <span className="text-muted-foreground">Prijs per minuut</span>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          step="0.01" 
                          value={pricing.price_per_minute} 
                          onChange={(e) => handlePricingChange("price_per_minute", parseFloat(e.target.value))} 
                          className="w-24 text-right" 
                        />
                        <span className="text-muted-foreground">€</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <span className="text-muted-foreground">Uurtarief</span>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          step="0.01" 
                          value={pricing.hourly_rate || 45} 
                          onChange={(e) => handlePricingChange("hourly_rate", parseFloat(e.target.value))} 
                          className="w-24 text-right" 
                        />
                        <span className="text-muted-foreground">€</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h3 className="font-medium">Toeslagen</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <span className="text-muted-foreground">Nachttoeslag</span>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          value={pricing.night_surcharge_percent || 0} 
                          onChange={(e) => handlePricingChange("night_surcharge_percent", parseInt(e.target.value))} 
                          className="w-24 text-right" 
                        />
                        <span className="text-muted-foreground">%</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <span className="text-muted-foreground">Weekendtoeslag</span>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          value={pricing.weekend_surcharge_percent || 0} 
                          onChange={(e) => handlePricingChange("weekend_surcharge_percent", parseInt(e.target.value))} 
                          className="w-24 text-right" 
                        />
                        <span className="text-muted-foreground">%</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <span className="text-muted-foreground">Luchthaventoeslag</span>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          step="0.01" 
                          value={pricing.airport_surcharge || 0} 
                          onChange={(e) => handlePricingChange("airport_surcharge", parseFloat(e.target.value))} 
                          className="w-24 text-right" 
                        />
                        <span className="text-muted-foreground">€</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Geen prijsconfiguratie gevonden
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
