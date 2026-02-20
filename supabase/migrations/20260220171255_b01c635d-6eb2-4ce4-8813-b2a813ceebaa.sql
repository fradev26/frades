
-- Create business_riders table
CREATE TABLE public.business_riders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rider_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invited_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'active',
  UNIQUE(business_owner_id, rider_user_id)
);

-- Enable RLS
ALTER TABLE public.business_riders ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Admins can manage all business riders"
ON public.business_riders FOR ALL
USING (public.is_admin());

CREATE POLICY "Managers can view own riders"
ON public.business_riders FOR SELECT
USING (business_owner_id = auth.uid());

CREATE POLICY "Managers can insert own riders"
ON public.business_riders FOR INSERT
WITH CHECK (business_owner_id = auth.uid());

CREATE POLICY "Managers can update own riders"
ON public.business_riders FOR UPDATE
USING (business_owner_id = auth.uid());

CREATE POLICY "Riders can view own membership"
ON public.business_riders FOR SELECT
USING (rider_user_id = auth.uid());

-- Add business_account_id to rides
ALTER TABLE public.rides ADD COLUMN business_account_id uuid REFERENCES public.profiles(id);

-- Create index for fast lookups
CREATE INDEX idx_rides_business_account_id ON public.rides(business_account_id);
CREATE INDEX idx_business_riders_owner ON public.business_riders(business_owner_id);
CREATE INDEX idx_business_riders_rider ON public.business_riders(rider_user_id);

-- RLS policy: business managers can view rides of their riders
CREATE POLICY "Business managers can view company rides"
ON public.rides FOR SELECT
USING (business_account_id = auth.uid());

-- Helper function to get business owner id for a rider
CREATE OR REPLACE FUNCTION public.get_business_owner_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT business_owner_id
  FROM public.business_riders
  WHERE rider_user_id = _user_id
    AND status = 'active'
  LIMIT 1
$$;
