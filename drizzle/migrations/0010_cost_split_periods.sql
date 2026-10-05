CREATE TABLE public.cost_split_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  start_month date NOT NULL UNIQUE CHECK (EXTRACT(DAY FROM start_month) = 1),
  driver_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid DEFAULT auth.uid()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cost_split_periods TO authenticated;
GRANT ALL ON public.cost_split_periods TO service_role;
ALTER TABLE public.cost_split_periods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read cost split" ON public.cost_split_periods FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins insert cost split" ON public.cost_split_periods FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update cost split" ON public.cost_split_periods FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete cost split" ON public.cost_split_periods FOR DELETE TO authenticated USING (public.is_admin());
INSERT INTO public.cost_split_periods (start_month, driver_ids, created_by) VALUES
  ('2025-01-01', ARRAY['a0c16ea6-969f-40a3-83e5-5247e4d5e375','0948103b-bf4a-474c-b0ef-3c3c5e068e23']::uuid[], NULL),
  ('2026-04-01', ARRAY['a0c16ea6-969f-40a3-83e5-5247e4d5e375','0948103b-bf4a-474c-b0ef-3c3c5e068e23','3470dc4c-e5f4-434a-b45b-a22620fd433f']::uuid[], NULL);