-- Drop existing policy
DROP POLICY IF EXISTS "Authenticated users can view vehicles" ON public.vehicles;

-- Create new policy that allows everyone (including anon users) to view available vehicles
CREATE POLICY "Anyone can view available vehicles"
  ON public.vehicles
  FOR SELECT
  USING (status = 'available');