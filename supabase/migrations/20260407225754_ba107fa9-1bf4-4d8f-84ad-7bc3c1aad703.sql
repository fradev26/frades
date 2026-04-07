CREATE POLICY "Drivers can view other driver profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  is_driver() AND id IN (SELECT profile_id FROM public.drivers)
);