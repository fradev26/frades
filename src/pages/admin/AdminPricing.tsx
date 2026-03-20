import { AdminLayout } from "@/components/admin/AdminLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { usePricingConfig, useUpdatePricingConfig } from "@/hooks/usePricing";
import { usePricingZones } from "@/hooks/usePricingZones";
import { PricingRouteTariffs } from "@/components/admin/pricing/PricingRouteTariffs";
import { PricingHourlyBlocks } from "@/components/admin/pricing/PricingHourlyBlocks";
import { PricingAirport } from "@/components/admin/pricing/PricingAirport";
import { PricingZonesHubs } from "@/components/admin/pricing/PricingZonesHubs";
import { PricingWaitingTime } from "@/components/admin/pricing/PricingWaitingTime";
import { PricingWaitingReport } from "@/components/admin/pricing/PricingWaitingReport";
import { PricingCostsDynamic } from "@/components/admin/pricing/PricingCostsDynamic";
import { PricingProfitability } from "@/components/admin/pricing/PricingProfitability";
import { PricingUtilization } from "@/components/admin/pricing/PricingUtilization";
import { PricingSimulator } from "@/components/admin/pricing/PricingSimulator";
import { PricingDiscounts } from "@/components/admin/pricing/PricingDiscounts";
import { ExtendedPricingConfig } from "@/lib/advancedPricing";
import { Route, Clock, Plane, MapPin, Timer, BarChart3, Target, Tag } from "lucide-react";

export default function AdminPricing() {
  const { data: pricing, isLoading } = usePricingConfig();
  const { data: zones = [] } = usePricingZones(pricing?.id);
  const updatePricing = useUpdatePricingConfig();

  const handlePricingChange = (field: string, value: number | boolean | { lat: number; lng: number } | null) => {
    if (!pricing) return;
    updatePricing.mutate({ id: pricing.id, [field]: value });
  };

  // Cast pricing to extended type with defaults
  const extendedPricing: ExtendedPricingConfig | null = pricing ? {
    ...pricing,
    fuel_cost_per_km: (pricing as any).fuel_cost_per_km ?? 0.15,
    maintenance_cost_per_km: (pricing as any).maintenance_cost_per_km ?? 0.08,
    tire_wear_per_km: (pricing as any).tire_wear_per_km ?? 0.02,
    depreciation_per_km: (pricing as any).depreciation_per_km ?? 0.12,
    driver_cost_per_hour: (pricing as any).driver_cost_per_hour ?? 18,
    insurance_cost_per_hour: (pricing as any).insurance_cost_per_hour ?? 2.5,
    platform_cost_per_hour: (pricing as any).platform_cost_per_hour ?? 1.5,
    license_cost_per_hour: (pricing as any).license_cost_per_hour ?? 0.5,
    hq_location: (pricing as any).hq_location ?? null,
    empty_km_cost: (pricing as any).empty_km_cost ?? 0.25,
    base_new_ride_probability: (pricing as any).base_new_ride_probability ?? 0.3,
    min_surge_multiplier: (pricing as any).min_surge_multiplier ?? 1,
    max_surge_multiplier: (pricing as any).max_surge_multiplier ?? 2.5,
    surge_enabled: (pricing as any).surge_enabled ?? false,
    traffic_factor: (pricing as any).traffic_factor ?? 1,
    weather_factor: (pricing as any).weather_factor ?? 1,
    event_factor: (pricing as any).event_factor ?? 1,
    peak_hour_factor: (pricing as any).peak_hour_factor ?? 1.15,
    min_driver_revenue_per_hour: (pricing as any).min_driver_revenue_per_hour ?? 25,
    min_business_margin_percent: (pricing as any).min_business_margin_percent ?? 20,
    target_profit_per_ride: (pricing as any).target_profit_per_ride ?? 15,
    eta_discount_enabled: (pricing as any).eta_discount_enabled ?? false,
    eta_discount_max_percent: (pricing as any).eta_discount_max_percent ?? 50,
    airport_surcharge_to: (pricing as any).airport_surcharge_to ?? 20,
    airport_surcharge_from: (pricing as any).airport_surcharge_from ?? 10,
    free_waiting_minutes: (pricing as any).free_waiting_minutes ?? 10,
    waiting_price_per_minute: (pricing as any).waiting_price_per_minute ?? 0.75,
    airport_free_waiting_minutes: (pricing as any).airport_free_waiting_minutes ?? 30,
  } : null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Prijsengine</h1>
          <p className="text-muted-foreground">Strategische prijsconfiguratie per ritmodus</p>
        </div>

        {isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : extendedPricing ? (
          <div className="space-y-6">
            <Tabs defaultValue="route" className="w-full">
              <TabsList className="flex flex-wrap gap-1 h-auto p-1 lg:inline-flex">
                <TabsTrigger value="route" className="flex items-center gap-2">
                  <Route className="h-4 w-4 hidden sm:block" />
                  <span>Route</span>
                </TabsTrigger>
                <TabsTrigger value="hourly" className="flex items-center gap-2">
                  <Clock className="h-4 w-4 hidden sm:block" />
                  <span>Uurboekingen</span>
                </TabsTrigger>
                <TabsTrigger value="airport" className="flex items-center gap-2">
                  <Plane className="h-4 w-4 hidden sm:block" />
                  <span>Luchthaven</span>
                </TabsTrigger>
                <TabsTrigger value="zones" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 hidden sm:block" />
                  <span>Zones & Hubs</span>
                </TabsTrigger>
                <TabsTrigger value="waiting" className="flex items-center gap-2">
                  <Timer className="h-4 w-4 hidden sm:block" />
                  <span>Wachttijd</span>
                </TabsTrigger>
                <TabsTrigger value="costs" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 hidden sm:block" />
                  <span>Kosten & Dynamisch</span>
                </TabsTrigger>
                <TabsTrigger value="profitability" className="flex items-center gap-2">
                  <Target className="h-4 w-4 hidden sm:block" />
                  <span>Rendement</span>
                </TabsTrigger>
                <TabsTrigger value="discounts" className="flex items-center gap-2">
                  <Tag className="h-4 w-4 hidden sm:block" />
                  <span>Kortingen</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="route" className="mt-6">
                <PricingRouteTariffs
                  pricing={{
                    base_price: extendedPricing.base_price,
                    price_per_km: extendedPricing.price_per_km,
                    price_per_minute: extendedPricing.price_per_minute,
                    hourly_rate: extendedPricing.hourly_rate,
                    night_surcharge_percent: extendedPricing.night_surcharge_percent,
                    weekend_surcharge_percent: extendedPricing.weekend_surcharge_percent,
                    peak_hour_factor: extendedPricing.peak_hour_factor,
                  }}
                  onUpdate={handlePricingChange}
                />
              </TabsContent>

              <TabsContent value="hourly" className="mt-6">
                <PricingHourlyBlocks />
              </TabsContent>

              <TabsContent value="airport" className="mt-6">
                <PricingAirport
                  pricing={{
                    airport_surcharge: extendedPricing.airport_surcharge,
                    airport_surcharge_to: extendedPricing.airport_surcharge_to,
                    airport_surcharge_from: extendedPricing.airport_surcharge_from,
                    airport_free_waiting_minutes: extendedPricing.airport_free_waiting_minutes,
                    free_waiting_minutes: extendedPricing.free_waiting_minutes,
                    waiting_price_per_minute: extendedPricing.waiting_price_per_minute,
                  }}
                  onUpdate={handlePricingChange}
                />
              </TabsContent>

              <TabsContent value="zones" className="mt-6">
                <PricingZonesHubs />
              </TabsContent>

              <TabsContent value="waiting" className="mt-6">
                <PricingWaitingTime
                  pricing={{
                    free_waiting_minutes: extendedPricing.free_waiting_minutes,
                    waiting_price_per_minute: extendedPricing.waiting_price_per_minute,
                    airport_free_waiting_minutes: extendedPricing.airport_free_waiting_minutes,
                  }}
                  onUpdate={handlePricingChange}
                />
                <div className="mt-6">
                  <PricingWaitingReport />
                </div>
              </TabsContent>

              <TabsContent value="costs" className="mt-6">
                <PricingCostsDynamic
                  pricing={{
                    fuel_cost_per_km: extendedPricing.fuel_cost_per_km,
                    maintenance_cost_per_km: extendedPricing.maintenance_cost_per_km,
                    tire_wear_per_km: extendedPricing.tire_wear_per_km,
                    depreciation_per_km: extendedPricing.depreciation_per_km,
                    driver_cost_per_hour: extendedPricing.driver_cost_per_hour,
                    insurance_cost_per_hour: extendedPricing.insurance_cost_per_hour,
                    platform_cost_per_hour: extendedPricing.platform_cost_per_hour,
                    license_cost_per_hour: extendedPricing.license_cost_per_hour,
                    surge_enabled: extendedPricing.surge_enabled,
                    min_surge_multiplier: extendedPricing.min_surge_multiplier,
                    max_surge_multiplier: extendedPricing.max_surge_multiplier,
                    traffic_factor: extendedPricing.traffic_factor,
                    weather_factor: extendedPricing.weather_factor,
                    event_factor: extendedPricing.event_factor,
                    hq_location: extendedPricing.hq_location,
                    empty_km_cost: extendedPricing.empty_km_cost,
                    base_new_ride_probability: extendedPricing.base_new_ride_probability,
                  }}
                  onUpdate={handlePricingChange}
                />
              </TabsContent>

              <TabsContent value="profitability" className="mt-6">
                <PricingProfitability
                  pricing={{
                    min_driver_revenue_per_hour: extendedPricing.min_driver_revenue_per_hour,
                    min_business_margin_percent: extendedPricing.min_business_margin_percent,
                    target_profit_per_ride: extendedPricing.target_profit_per_ride,
                    base_price: extendedPricing.base_price,
                    price_per_km: extendedPricing.price_per_km,
                    price_per_minute: extendedPricing.price_per_minute,
                    fuel_cost_per_km: extendedPricing.fuel_cost_per_km,
                    maintenance_cost_per_km: extendedPricing.maintenance_cost_per_km,
                    tire_wear_per_km: extendedPricing.tire_wear_per_km,
                    depreciation_per_km: extendedPricing.depreciation_per_km,
                    driver_cost_per_hour: extendedPricing.driver_cost_per_hour,
                    insurance_cost_per_hour: extendedPricing.insurance_cost_per_hour,
                    platform_cost_per_hour: extendedPricing.platform_cost_per_hour,
                    license_cost_per_hour: extendedPricing.license_cost_per_hour,
                  }}
                  onUpdate={handlePricingChange}
                />
                <div className="mt-6">
                  <PricingUtilization />
                </div>
              </TabsContent>

              <TabsContent value="discounts" className="mt-6">
                <PricingDiscounts />
              </TabsContent>
            </Tabs>

            {/* Always visible simulator */}
            <div className="pt-6 border-t">
              <PricingSimulator pricing={extendedPricing} zones={zones} />
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Geen prijsconfiguratie gevonden
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
