-- Allow anonymous users to still see basic active pricing (needed for homepage display)
DROP POLICY IF EXISTS "Authenticated can view basic active pricing" ON public.pricing_config;

CREATE POLICY "Anyone can view basic active pricing" 
ON public.pricing_config 
FOR SELECT 
USING (is_active = true);