-- Allow business owners to view profiles of their riders
CREATE POLICY "Business owners can view rider profiles"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM business_riders
    WHERE business_riders.business_owner_id = auth.uid()
    AND business_riders.rider_user_id = profiles.id
  )
);