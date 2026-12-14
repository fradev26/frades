CREATE TABLE public.apex_revenue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  brand text NOT NULL CHECK (brand IN ('Detailing', 'Collection Care')),
  description text,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid DEFAULT auth.uid()
);
CREATE INDEX idx_apex_revenue_month ON public.apex_revenue (month);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.apex_revenue TO authenticated;
GRANT ALL ON public.apex_revenue TO service_role;
ALTER TABLE public.apex_revenue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read apex revenue" ON public.apex_revenue FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins insert apex revenue" ON public.apex_revenue FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update apex revenue" ON public.apex_revenue FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete apex revenue" ON public.apex_revenue FOR DELETE TO authenticated USING (public.is_admin());