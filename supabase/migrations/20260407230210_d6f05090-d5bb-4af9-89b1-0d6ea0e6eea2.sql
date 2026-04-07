CREATE POLICY "Drivers can view all completed rides"
ON public.rides
FOR SELECT
TO authenticated
USING (
  is_driver() AND status = 'completed'
);

CREATE POLICY "Drivers can view all daily receipts"
ON public.driver_daily_receipts
FOR SELECT
TO authenticated
USING (
  is_driver()
);