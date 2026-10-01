CREATE TABLE public.chiron_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  sender_mode text NOT NULL DEFAULT 'legacy' CHECK (sender_mode IN ('legacy','outbox')),
  outbox_environment text NOT NULL DEFAULT 'acceptance' CHECK (outbox_environment IN ('acceptance','production')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid NULL
);
GRANT SELECT ON public.chiron_settings TO authenticated;
GRANT ALL ON public.chiron_settings TO service_role;
ALTER TABLE public.chiron_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read chiron_settings" ON public.chiron_settings FOR SELECT TO authenticated USING (public.is_admin());
CREATE TRIGGER update_chiron_settings_updated_at BEFORE UPDATE ON public.chiron_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.chiron_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.chiron_test_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  scenario text NOT NULL,
  request_body text,
  http_status integer,
  response jsonb,
  outcome text,
  expected text,
  matches boolean,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.chiron_test_runs TO authenticated;
GRANT ALL ON public.chiron_test_runs TO service_role;
ALTER TABLE public.chiron_test_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read chiron_test_runs" ON public.chiron_test_runs FOR SELECT TO authenticated USING (public.is_admin());
CREATE INDEX idx_chiron_test_runs_run ON public.chiron_test_runs (run_id, created_at);