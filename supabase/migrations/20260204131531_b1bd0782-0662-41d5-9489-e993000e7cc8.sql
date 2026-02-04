
-- Allow anonymous users to read driver_availability for booking flow
DROP POLICY IF EXISTS "Drivers can view and manage their own availability" ON public.driver_availability;
DROP POLICY IF EXISTS "Admins can manage all driver availability" ON public.driver_availability;

-- Recreate admin policy
CREATE POLICY "Admins can manage all driver availability"
  ON public.driver_availability
  FOR ALL
  USING (is_admin());

-- Allow drivers to manage their own
CREATE POLICY "Drivers can manage their own availability"
  ON public.driver_availability
  FOR ALL
  USING (driver_id = get_driver_id());

-- Allow public read for booking flow
CREATE POLICY "Anyone can view driver availability"
  ON public.driver_availability
  FOR SELECT
  USING (true);

-- Allow anonymous users to read drivers table (for vehicle assignment lookup)
DROP POLICY IF EXISTS "Drivers can view their own record" ON public.drivers;
DROP POLICY IF EXISTS "Admins can manage drivers" ON public.drivers;

-- Recreate admin policy
CREATE POLICY "Admins can manage drivers"
  ON public.drivers
  FOR ALL
  USING (is_admin());

-- Allow drivers to view their own
CREATE POLICY "Drivers can view their own record"
  ON public.drivers
  FOR SELECT
  USING (profile_id = auth.uid());

-- Allow public read for booking flow (to check vehicle assignments)
CREATE POLICY "Anyone can view drivers for booking"
  ON public.drivers
  FOR SELECT
  USING (true);
