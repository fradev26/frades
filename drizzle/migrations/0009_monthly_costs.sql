CREATE TABLE public.monthly_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  category text NOT NULL,
  description text,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid DEFAULT auth.uid()
);
CREATE INDEX idx_monthly_costs_month ON public.monthly_costs (month);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.monthly_costs TO authenticated;
GRANT ALL ON public.monthly_costs TO service_role;
ALTER TABLE public.monthly_costs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read monthly costs" ON public.monthly_costs FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins insert monthly costs" ON public.monthly_costs FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update monthly costs" ON public.monthly_costs FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete monthly costs" ON public.monthly_costs FOR DELETE TO authenticated USING (public.is_admin());