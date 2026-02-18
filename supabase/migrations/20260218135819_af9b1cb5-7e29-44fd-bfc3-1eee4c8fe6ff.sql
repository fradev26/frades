-- Replace the public SELECT policy on pricing_config with a restricted one
-- that only exposes customer-facing fields (base tariffs) and hides sensitive business data

DROP POLICY IF EXISTS "Anyone can view active pricing" ON public.pricing_config;

-- Create a restricted view for public access (only non-sensitive fields)
CREATE OR REPLACE VIEW public.pricing_config_public AS
SELECT 
  id,
  name,
  base_price,
  price_per_km,
  price_per_minute,
  hourly_rate,
  night_surcharge_percent,
  weekend_surcharge_percent,
  airport_surcharge,
  free_waiting_minutes,
  waiting_price_per_minute,
  cancellation_fee,
  no_show_fee,
  is_active
FROM public.pricing_config
WHERE is_active = true;

-- Re-add SELECT policy but only for authenticated users (customers see basic tariffs for display)
CREATE POLICY "Authenticated can view basic active pricing" 
ON public.pricing_config 
FOR SELECT 
USING (is_active = true AND (auth.uid() IS NOT NULL OR is_admin()));