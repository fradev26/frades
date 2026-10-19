ALTER TABLE public.monthly_costs ADD COLUMN IF NOT EXISTS driver_id uuid REFERENCES public.drivers(id) ON DELETE SET NULL;

CREATE TABLE public.driver_balance_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  month date NOT NULL,
  type text NOT NULL CHECK (type IN ('startsaldo','correctie','terugbetaling')),
  amount numeric NOT NULL,
  note text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by uuid,
  revoke_reason text
);
GRANT SELECT, INSERT, UPDATE ON public.driver_balance_entries TO authenticated;
GRANT ALL ON public.driver_balance_entries TO service_role;
ALTER TABLE public.driver_balance_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lezen saldo" ON public.driver_balance_entries FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins schrijven saldo" ON public.driver_balance_entries FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins trekken saldo in" ON public.driver_balance_entries FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE UNIQUE INDEX uq_driver_active_startsaldo ON public.driver_balance_entries (driver_id) WHERE type = 'startsaldo' AND revoked_at IS NULL;

CREATE OR REPLACE FUNCTION public.guard_driver_balance_entry() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.revoked_at := NULL; NEW.revoked_by := NULL; NEW.revoke_reason := NULL;
    NEW.month := date_trunc('month', NEW.month)::date;
    RETURN NEW;
  END IF;
  IF OLD.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'Deze beweging is al ingetrokken'; END IF;
  IF NEW.driver_id <> OLD.driver_id OR NEW.month <> OLD.month OR NEW.type <> OLD.type OR NEW.amount <> OLD.amount
     OR NEW.created_at <> OLD.created_at OR NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.note IS DISTINCT FROM OLD.note THEN
    RAISE EXCEPTION 'Saldobewegingen kunnen niet gewijzigd worden, enkel ingetrokken';
  END IF;
  IF NEW.revoked_at IS NULL OR coalesce(btrim(NEW.revoke_reason), '') = '' THEN
    RAISE EXCEPTION 'Een reden is verplicht om in te trekken';
  END IF;
  NEW.revoked_by := auth.uid();
  RETURN NEW;
END $$;
CREATE TRIGGER trg_guard_driver_balance_entry BEFORE INSERT OR UPDATE ON public.driver_balance_entries
  FOR EACH ROW EXECUTE FUNCTION public.guard_driver_balance_entry();

CREATE TABLE public.driver_balance_settings (
  driver_id uuid PRIMARY KEY REFERENCES public.drivers(id) ON DELETE CASCADE,
  exit_date date,
  reference_start date NOT NULL DEFAULT date '2026-07-09',
  reference_end date NOT NULL DEFAULT date '2026-09-30',
  updated_by uuid DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.driver_balance_settings TO authenticated;
GRANT ALL ON public.driver_balance_settings TO service_role;
ALTER TABLE public.driver_balance_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lezen saldo-instellingen" ON public.driver_balance_settings FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins maken saldo-instellingen" ON public.driver_balance_settings FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins wijzigen saldo-instellingen" ON public.driver_balance_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Internal: all balance inputs for one driver. Not callable by clients.
CREATE OR REPLACE FUNCTION public.driver_balance_data(p_driver_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH all_drivers AS (SELECT array_agg(id) ids FROM drivers),
  cm AS (SELECT DISTINCT month FROM monthly_costs),
  shares AS (
    SELECT cm.month,
      coalesce((SELECT sum(amount) FROM monthly_costs c WHERE c.month = cm.month AND c.driver_id IS NULL), 0) shared_total,
      coalesce((SELECT sum(amount) FROM monthly_costs c WHERE c.month = cm.month AND c.driver_id = p_driver_id), 0) direct,
      coalesce((SELECT array(SELECT unnest(s.driver_ids) INTERSECT SELECT unnest(a.ids))
                FROM cost_split_periods s WHERE s.start_month <= cm.month AND (s.end_month IS NULL OR cm.month <= s.end_month)
                ORDER BY s.start_month LIMIT 1), a.ids) sharers
    FROM cm, all_drivers a
  ),
  months AS (
    SELECT to_char(month, 'YYYY-MM') m,
      CASE WHEN p_driver_id = ANY(sharers) AND cardinality(sharers) > 0 THEN shared_total / cardinality(sharers) ELSE 0 END shared,
      direct
    FROM shares
  ),
  ext AS (
    SELECT to_char(g, 'YYYY-MM') m, sum(e.amount / (SELECT count(*) FROM generate_series(e.start_month, e.end_month, interval '1 month'))) amount
    FROM monthly_external_revenue e, generate_series(e.start_month, e.end_month, interval '1 month') g
    WHERE e.driver_id = p_driver_id GROUP BY 1
  ),
  rd AS (
    SELECT ((pickup_time AT TIME ZONE 'Europe/Brussels') - interval '4 hours')::date d, sum(coalesce(price, 0)) amt
    FROM rides WHERE driver_id = p_driver_id AND status = 'completed' GROUP BY 1
  ),
  rc AS (
    SELECT date d, sum(amount) amt, sum(hours_worked) hrs FROM driver_daily_receipts WHERE driver_id = p_driver_id GROUP BY 1
  ),
  days AS (
    SELECT coalesce(rd.d, rc.d) d, coalesce(rd.amt, 0) rides, coalesce(rc.amt, 0) receipts, rc.hrs hours
    FROM rd FULL JOIN rc ON rd.d = rc.d
  )
  SELECT jsonb_build_object(
    'driver_id', p_driver_id,
    'name', (SELECT coalesce(p.full_name, p.email) FROM drivers dr JOIN profiles p ON p.id = dr.profile_id WHERE dr.id = p_driver_id),
    'months', coalesce((SELECT jsonb_agg(jsonb_build_object('month', k, 'shared', coalesce(mo.shared, 0), 'direct', coalesce(mo.direct, 0), 'external', coalesce(ext.amount, 0)) ORDER BY k)
       FROM (SELECT m k FROM months UNION SELECT m FROM ext) keys LEFT JOIN months mo ON mo.m = k LEFT JOIN ext ON ext.m = k), '[]'::jsonb),
    'days', coalesce((SELECT jsonb_agg(jsonb_build_object('date', to_char(d, 'YYYY-MM-DD'), 'rides', rides, 'receipts', receipts, 'hours', hours) ORDER BY d) FROM days), '[]'::jsonb),
    'entries', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'month', to_char(month, 'YYYY-MM'), 'type', type, 'amount', amount, 'note', note,
         'created_at', created_at, 'created_by_name', (SELECT coalesce(full_name, email) FROM profiles WHERE id = created_by),
         'revoked_at', revoked_at, 'revoke_reason', revoke_reason) ORDER BY created_at)
       FROM driver_balance_entries WHERE driver_id = p_driver_id), '[]'::jsonb),
    'settings', (SELECT jsonb_build_object('exit_date', exit_date, 'reference_start', reference_start, 'reference_end', reference_end)
       FROM driver_balance_settings WHERE driver_id = p_driver_id)
  )
$$;
REVOKE ALL ON FUNCTION public.driver_balance_data(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_my_balance() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.get_driver_id();
BEGIN
  IF v IS NULL THEN RAISE EXCEPTION 'Geen chauffeur' USING ERRCODE = '42501'; END IF;
  RETURN public.driver_balance_data(v);
END $$;
REVOKE ALL ON FUNCTION public.get_my_balance() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_balance() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_driver_balance(p_driver_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Alleen admins' USING ERRCODE = '42501'; END IF;
  RETURN public.driver_balance_data(p_driver_id);
END $$;
REVOKE ALL ON FUNCTION public.get_driver_balance(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_driver_balance(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.replace_monthly_costs(p_rows jsonb) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Alleen admins' USING ERRCODE = '42501'; END IF;
  DELETE FROM monthly_costs WHERE month IN (SELECT DISTINCT (r->>'month')::date FROM jsonb_array_elements(p_rows) r);
  INSERT INTO monthly_costs (month, category, description, amount, driver_id, created_by)
  SELECT (r->>'month')::date, r->>'category', nullif(r->>'description', ''), (r->>'amount')::numeric, nullif(r->>'driver_id', '')::uuid, auth.uid()
  FROM jsonb_array_elements(p_rows) r;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.replace_monthly_costs(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.replace_monthly_costs(jsonb) TO authenticated;