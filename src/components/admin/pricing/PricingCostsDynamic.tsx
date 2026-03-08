import { PricingOperationalCosts } from "./PricingOperationalCosts";
import { PricingDynamicFactors } from "./PricingDynamicFactors";

interface PricingCostsDynamicProps {
  pricing: {
    fuel_cost_per_km: number;
    maintenance_cost_per_km: number;
    tire_wear_per_km: number;
    depreciation_per_km: number;
    driver_cost_per_hour: number;
    insurance_cost_per_hour: number;
    platform_cost_per_hour: number;
    license_cost_per_hour: number;
    surge_enabled: boolean;
    min_surge_multiplier: number;
    max_surge_multiplier: number;
    traffic_factor: number;
    weather_factor: number;
    event_factor: number;
    hq_location: { lat: number; lng: number } | null;
    empty_km_cost: number;
    base_new_ride_probability: number;
  };
  onUpdate: (field: string, value: number | boolean | { lat: number; lng: number } | null) => void;
}

export function PricingCostsDynamic({ pricing, onUpdate }: PricingCostsDynamicProps) {
  return (
    <div className="space-y-8">
      <PricingOperationalCosts
        pricing={{
          fuel_cost_per_km: pricing.fuel_cost_per_km,
          maintenance_cost_per_km: pricing.maintenance_cost_per_km,
          tire_wear_per_km: pricing.tire_wear_per_km,
          depreciation_per_km: pricing.depreciation_per_km,
          driver_cost_per_hour: pricing.driver_cost_per_hour,
          insurance_cost_per_hour: pricing.insurance_cost_per_hour,
          platform_cost_per_hour: pricing.platform_cost_per_hour,
          license_cost_per_hour: pricing.license_cost_per_hour,
        }}
        onUpdate={onUpdate}
      />
      <PricingDynamicFactors
        pricing={{
          surge_enabled: pricing.surge_enabled,
          min_surge_multiplier: pricing.min_surge_multiplier,
          max_surge_multiplier: pricing.max_surge_multiplier,
          traffic_factor: pricing.traffic_factor,
          weather_factor: pricing.weather_factor,
          event_factor: pricing.event_factor,
          hq_location: pricing.hq_location,
          empty_km_cost: pricing.empty_km_cost,
          base_new_ride_probability: pricing.base_new_ride_probability,
        }}
        onUpdate={onUpdate}
      />
    </div>
  );
}
