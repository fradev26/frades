CREATE TABLE public.driver_current_account_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  type text NOT NULL CHECK (type IN ('voorschot','storting','voorgeschoten_kost','uitbetaling','beginstand')),
  amount numeric NOT NULL,
  note text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by uuid,
  revoke_reason text
);
GRANT SELECT, INSERT, UPDATE ON public.driver_current_account_entries TO authenticated;
GRANT ALL ON public.driver_current_account_entries TO service_role;
ALTER TABLE public.driver_current_account_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lezen rekening courant" ON public.driver_current_account_entries FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins schrijven rekening courant" ON public.driver_current_account_entries FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins trekken rekening courant in" ON public.driver_current_account_entries FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE UNIQUE INDEX uq_driver_active_beginstand ON public.driver_current_account_entries (driver_id) WHERE type = 'beginstand' AND revoked_at IS NULL;

-- Positief = chauffeur is FRADES verschuldigd; negatief = FRADES is de chauffeur verschuldigd.
-- Het teken wordt hier afgedwongen: voorschot/uitbetaling tellen op, storting/voorgeschoten kost gaan eraf, beginstand mag negatief.
CREATE OR REPLACE FUNCTION public.guard_current_account_entry() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.revoked_at := NULL; NEW.revoked_by := NULL; NEW.revoke_reason := NULL;
    IF NEW.type IN ('voorschot','uitbetaling') THEN NEW.amount := abs(NEW.amount);
    ELSIF NEW.type IN ('storting','voorgeschoten_kost') THEN NEW.amount := -abs(NEW.amount);
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'Deze beweging is al ingetrokken'; END IF;
  IF NEW.driver_id <> OLD.driver_id OR NEW.entry_date <> OLD.entry_date OR NEW.type <> OLD.type OR NEW.amount <> OLD.amount
     OR NEW.created_at <> OLD.created_at OR NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.note IS DISTINCT FROM OLD.note THEN
    RAISE EXCEPTION 'Rekening-courantbewegingen kunnen niet gewijzigd worden, enkel ingetrokken';
  END IF;
  IF NEW.revoked_at IS NULL OR coalesce(btrim(NEW.revoke_reason), '') = '' THEN
    RAISE EXCEPTION 'Een reden is verplicht om in te trekken';
  END IF;
  NEW.revoked_by := auth.uid();
  RETURN NEW;
END $$;
CREATE TRIGGER trg_guard_current_account_entry BEFORE INSERT OR UPDATE ON public.driver_current_account_entries
  FOR EACH ROW EXECUTE FUNCTION public.guard_current_account_entry();

-- Uitbreiding: rekening courant van de eigen chauffeur meegeven (los van saldo/resultaat).
CREATE OR REPLACE FUNCTION public.driver_balance_data(p_driver_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 WITH cm AS (SELECT DISTINCT month FROM monthly_costs),
 months AS (
 SELECT to_char(cm.month,'YYYY-MM') m, s.shared_equal+s.shared_km shared,s.shared_equal,s.shared_km,s.direct,s.km_share,s.km_fallback,s.has_km_cost,s.own_km
 FROM cm CROSS JOIN LATERAL public.monthly_driver_cost_share(cm.month) s WHERE s.driver_id=p_driver_id
 ),
 ext AS (
 SELECT to_char(g,'YYYY-MM') m, sum(e.amount/(SELECT count(*) FROM generate_series(e.start_month,e.end_month,interval '1 month'))) amount
 FROM monthly_external_revenue e,generate_series(e.start_month,e.end_month,interval '1 month') g WHERE e.driver_id=p_driver_id GROUP BY 1
 ),
 rd AS (SELECT ((pickup_time AT TIME ZONE 'Europe/Brussels')-interval '4 hours')::date d,sum(coalesce(price,0)) amt FROM rides WHERE driver_id=p_driver_id AND status='completed' GROUP BY 1),
 rc AS (SELECT date d,sum(amount) amt,sum(hours_worked) hrs FROM driver_daily_receipts WHERE driver_id=p_driver_id GROUP BY 1),
 days AS (SELECT coalesce(rd.d,rc.d) d,coalesce(rd.amt,0) rides,coalesce(rc.amt,0) receipts,rc.hrs hours FROM rd FULL JOIN rc ON rd.d=rc.d)
 SELECT jsonb_build_object(
 'driver_id',p_driver_id,
 'name',(SELECT coalesce(p.full_name,p.email) FROM drivers dr JOIN profiles p ON p.id=dr.profile_id WHERE dr.id=p_driver_id),
 'months',coalesce((SELECT jsonb_agg(jsonb_build_object('month',k,'shared',coalesce(mo.shared,0),'shared_equal',coalesce(mo.shared_equal,0),'shared_km',coalesce(mo.shared_km,0),'direct',coalesce(mo.direct,0),'km_share',coalesce(mo.km_share,0),'km_fallback',coalesce(mo.km_fallback,false),'has_km_cost',coalesce(mo.has_km_cost,false),'km',coalesce(mo.own_km,0),'external',coalesce(ext.amount,0)) ORDER BY k) FROM (SELECT m k FROM months UNION SELECT m FROM ext) keys LEFT JOIN months mo ON mo.m=k LEFT JOIN ext ON ext.m=k),'[]'::jsonb),
 'days',coalesce((SELECT jsonb_agg(jsonb_build_object('date',to_char(d,'YYYY-MM-DD'),'rides',rides,'receipts',receipts,'hours',hours) ORDER BY d) FROM days),'[]'::jsonb),
 'entries',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'month',to_char(month,'YYYY-MM'),'type',type,'amount',amount,'note',note,'created_at',created_at,'created_by_name',(SELECT coalesce(full_name,email) FROM profiles WHERE id=created_by),'revoked_at',revoked_at,'revoke_reason',revoke_reason) ORDER BY created_at) FROM driver_balance_entries WHERE driver_id=p_driver_id),'[]'::jsonb),
 'current_account',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'date',to_char(entry_date,'YYYY-MM-DD'),'type',type,'amount',amount,'note',note,'created_at',created_at,'created_by_name',(SELECT coalesce(full_name,email) FROM profiles WHERE id=created_by),'revoked_at',revoked_at,'revoke_reason',revoke_reason) ORDER BY entry_date, created_at) FROM driver_current_account_entries WHERE driver_id=p_driver_id),'[]'::jsonb),
 'settings',(SELECT jsonb_build_object('exit_date',exit_date,'reference_start',reference_start,'reference_end',reference_end) FROM driver_balance_settings WHERE driver_id=p_driver_id));
$$;
REVOKE ALL ON FUNCTION public.driver_balance_data(uuid) FROM PUBLIC, anon, authenticated;