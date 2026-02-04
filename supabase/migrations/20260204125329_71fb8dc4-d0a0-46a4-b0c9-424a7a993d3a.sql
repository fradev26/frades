-- Systeeminstellingen tabel
CREATE TABLE IF NOT EXISTS public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL DEFAULT 'false',
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- RLS: Alleen admins kunnen lezen en schrijven
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage settings"
  ON public.system_settings
  FOR ALL
  USING (is_admin());

-- Publieke leestoegang voor demo_mode check (nodig voor booking flow)
CREATE POLICY "Anyone can read demo mode setting"
  ON public.system_settings
  FOR SELECT
  USING (key = 'demo_mode_payments');

-- Initiële demo mode setting
INSERT INTO public.system_settings (key, value)
VALUES ('demo_mode_payments', 'false')
ON CONFLICT (key) DO NOTHING;