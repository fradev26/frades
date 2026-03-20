
-- Create discount type enum
CREATE TYPE public.discount_type AS ENUM ('percentage', 'fixed_amount');

-- Create customer_discounts table
CREATE TABLE public.customer_discounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  discount_type discount_type NOT NULL,
  discount_value NUMERIC NOT NULL,
  reason TEXT,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_until TIMESTAMPTZ,
  max_uses INTEGER,
  times_used INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.customer_discounts ENABLE ROW LEVEL SECURITY;

-- Admin full access
CREATE POLICY "Admins can manage all discounts"
ON public.customer_discounts
FOR ALL
USING (public.is_admin());

-- Customers can view their own discounts
CREATE POLICY "Customers can view own discounts"
ON public.customer_discounts
FOR SELECT
USING (customer_id = auth.uid());

-- Trigger for updated_at
CREATE TRIGGER update_customer_discounts_updated_at
BEFORE UPDATE ON public.customer_discounts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
