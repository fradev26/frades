-- RLS Policy zodat chauffeurs ritten kunnen zien van hun toegewezen wagen
-- First drop the existing driver ride policy and recreate with vehicle-based logic

DROP POLICY IF EXISTS "Drivers can view assigned rides" ON public.rides;

-- New policy: Drivers can view rides where their assigned vehicle is used
CREATE POLICY "Drivers can view rides of their vehicle"
ON public.rides
FOR SELECT
USING (
  vehicle_id IN (
    SELECT vehicle_id FROM public.drivers 
    WHERE profile_id = auth.uid() 
    AND vehicle_id IS NOT NULL
  )
);

-- Also allow drivers to update rides of their vehicle (for status updates)
DROP POLICY IF EXISTS "Drivers can update assigned rides" ON public.rides;

CREATE POLICY "Drivers can update rides of their vehicle"
ON public.rides
FOR UPDATE
USING (
  vehicle_id IN (
    SELECT vehicle_id FROM public.drivers 
    WHERE profile_id = auth.uid() 
    AND vehicle_id IS NOT NULL
  )
);