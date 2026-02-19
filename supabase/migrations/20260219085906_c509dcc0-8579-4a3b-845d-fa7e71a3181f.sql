
-- 1. Business bookings config (flat rates voor luchthavens en dagblokken)
CREATE TABLE public.business_bookings_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  name text NOT NULL,
  price numeric NOT NULL,
  description text,
  included_waiting_minutes integer DEFAULT 0,
  max_hours integer,
  extra_hour_rate numeric,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.business_bookings_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage business config"
  ON public.business_bookings_config FOR ALL
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Authenticated users can view active config"
  ON public.business_bookings_config FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE TRIGGER update_business_bookings_config_updated_at
  BEFORE UPDATE ON public.business_bookings_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Corporate premium status
CREATE TABLE public.corporate_premium_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_premium boolean NOT NULL DEFAULT false,
  monthly_ride_count integer NOT NULL DEFAULT 0,
  premium_since timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.corporate_premium_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own premium status"
  ON public.corporate_premium_status FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all premium status"
  ON public.corporate_premium_status FOR ALL
  TO authenticated
  USING (public.is_admin());

CREATE TRIGGER update_corporate_premium_status_updated_at
  BEFORE UPDATE ON public.corporate_premium_status
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Kolommen toevoegen aan rides
ALTER TABLE public.rides
  ADD COLUMN ride_type text NOT NULL DEFAULT 'standard',
  ADD COLUMN corporate_discount_applied numeric NOT NULL DEFAULT 0;

-- 4. Kolom toevoegen aan profiles
ALTER TABLE public.profiles
  ADD COLUMN billing_address text;

-- 5. Seed data voor business_bookings_config
INSERT INTO public.business_bookings_config (type, name, price, description, included_waiting_minutes, max_hours, extra_hour_rate)
VALUES
  ('airport_flat_rate', 'Brussels Airport', 175, 'Premium Airport Service – inclusief vluchttracking & parkeerkosten', 30, NULL, NULL),
  ('airport_flat_rate', 'Eindhoven Airport', 195, 'Premium Airport Service – inclusief vluchttracking & parkeerkosten', 30, NULL, NULL),
  ('airport_flat_rate', 'Düsseldorf Airport', 295, 'Premium Airport Service – inclusief vluchttracking & parkeerkosten', 30, NULL, NULL),
  ('executive_block', 'Halve Dag', 360, 'Executive chauffeurservice – 4 uur inclusief', 15, 4, 85),
  ('executive_block', 'Volledige Dag', 690, 'Executive chauffeurservice – 8 uur inclusief', 15, 8, 85);
