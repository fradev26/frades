CREATE TABLE public.monthly_external_revenue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  source text NOT NULL,
  description text,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid DEFAULT auth.uid()
);
CREATE INDEX idx_monthly_external_revenue_month ON public.monthly_external_revenue (month, driver_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.monthly_external_revenue TO authenticated;
GRANT ALL ON public.monthly_external_revenue TO service_role;
ALTER TABLE public.monthly_external_revenue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read external revenue" ON public.monthly_external_revenue FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins insert external revenue" ON public.monthly_external_revenue FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update external revenue" ON public.monthly_external_revenue FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete external revenue" ON public.monthly_external_revenue FOR DELETE TO authenticated USING (public.is_admin());

ALTER TABLE public.cost_split_periods ADD COLUMN end_month date CHECK (end_month IS NULL OR EXTRACT(DAY FROM end_month) = 1);

CREATE OR REPLACE FUNCTION public.validate_cost_split_period()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_other record;
BEGIN
  IF NEW.end_month IS NOT NULL AND NEW.end_month < NEW.start_month THEN
    RAISE EXCEPTION 'Eindmaand ligt vóór de startmaand';
  END IF;
  SELECT start_month, end_month INTO v_other FROM public.cost_split_periods p
  WHERE p.id <> NEW.id
    AND p.start_month <= COALESCE(NEW.end_month, 'infinity'::date)
    AND COALESCE(p.end_month, 'infinity'::date) >= NEW.start_month
  LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'Periode overlapt met periode vanaf % (t.e.m. %)', to_char(v_other.start_month, 'MM/YYYY'), COALESCE(to_char(v_other.end_month, 'MM/YYYY'), 'lopend');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_validate_cost_split_period BEFORE INSERT OR UPDATE ON public.cost_split_periods
FOR EACH ROW EXECUTE FUNCTION public.validate_cost_split_period();