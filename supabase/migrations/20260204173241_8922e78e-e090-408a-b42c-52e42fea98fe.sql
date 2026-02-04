-- Extend pricing_config with operational costs, repositioning, surge, and profitability settings
ALTER TABLE public.pricing_config
-- Operational costs - Variable (per km)
ADD COLUMN IF NOT EXISTS fuel_cost_per_km numeric DEFAULT 0.15,
ADD COLUMN IF NOT EXISTS maintenance_cost_per_km numeric DEFAULT 0.08,
ADD COLUMN IF NOT EXISTS tire_wear_per_km numeric DEFAULT 0.02,
ADD COLUMN IF NOT EXISTS depreciation_per_km numeric DEFAULT 0.12,
-- Operational costs - Fixed (per hour)
ADD COLUMN IF NOT EXISTS driver_cost_per_hour numeric DEFAULT 18.00,
ADD COLUMN IF NOT EXISTS insurance_cost_per_hour numeric DEFAULT 2.50,
ADD COLUMN IF NOT EXISTS platform_cost_per_hour numeric DEFAULT 1.50,
ADD COLUMN IF NOT EXISTS license_cost_per_hour numeric DEFAULT 0.50,
-- Repositioning
ADD COLUMN IF NOT EXISTS hq_location jsonb DEFAULT NULL,
ADD COLUMN IF NOT EXISTS empty_km_cost numeric DEFAULT 0.25,
ADD COLUMN IF NOT EXISTS base_new_ride_probability numeric DEFAULT 0.3,
-- Surge pricing
ADD COLUMN IF NOT EXISTS min_surge_multiplier numeric DEFAULT 1.0,
ADD COLUMN IF NOT EXISTS max_surge_multiplier numeric DEFAULT 2.5,
ADD COLUMN IF NOT EXISTS surge_enabled boolean DEFAULT false,
-- Risk factors
ADD COLUMN IF NOT EXISTS traffic_factor numeric DEFAULT 1.0,
ADD COLUMN IF NOT EXISTS weather_factor numeric DEFAULT 1.0,
ADD COLUMN IF NOT EXISTS event_factor numeric DEFAULT 1.0,
ADD COLUMN IF NOT EXISTS peak_hour_factor numeric DEFAULT 1.15,
-- Profitability targets
ADD COLUMN IF NOT EXISTS min_driver_revenue_per_hour numeric DEFAULT 25.00,
ADD COLUMN IF NOT EXISTS min_business_margin_percent numeric DEFAULT 20.00,
ADD COLUMN IF NOT EXISTS target_profit_per_ride numeric DEFAULT 15.00;

-- Create pricing_zones table
CREATE TABLE IF NOT EXISTS public.pricing_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pricing_config_id uuid NOT NULL REFERENCES public.pricing_config(id) ON DELETE CASCADE,
  name text NOT NULL,
  coordinates jsonb DEFAULT '[]'::jsonb,
  center_lat numeric,
  center_lng numeric,
  radius_km numeric DEFAULT 5.0,
  demand_score numeric DEFAULT 5.0 CHECK (demand_score >= 0 AND demand_score <= 10),
  supply_score numeric DEFAULT 5.0 CHECK (supply_score >= 0 AND supply_score <= 10),
  multiplier numeric DEFAULT 1.0 CHECK (multiplier >= 0.5 AND multiplier <= 3.0),
  new_ride_probability numeric DEFAULT 0.3 CHECK (new_ride_probability >= 0 AND new_ride_probability <= 1),
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on pricing_zones
ALTER TABLE public.pricing_zones ENABLE ROW LEVEL SECURITY;

-- RLS policies for pricing_zones
CREATE POLICY "Admins can manage pricing zones"
  ON public.pricing_zones
  FOR ALL
  USING (is_admin());

CREATE POLICY "Anyone can view active pricing zones"
  ON public.pricing_zones
  FOR SELECT
  USING (is_active = true);

-- Trigger for updated_at
CREATE TRIGGER update_pricing_zones_updated_at
  BEFORE UPDATE ON public.pricing_zones
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();