-- Add explicit SELECT policy for revenue_daily table
-- The existing FOR ALL policy should cover this, but explicit policies are clearer
CREATE POLICY "Admins can view revenue data"
  ON public.revenue_daily
  FOR SELECT
  TO authenticated
  USING (is_admin());