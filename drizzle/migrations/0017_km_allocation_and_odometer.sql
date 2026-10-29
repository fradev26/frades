ALTER TABLE public.driver_daily_receipts
  ADD COLUMN odometer_start numeric,
  ADD COLUMN odometer_end numeric,
  ADD COLUMN vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  ADD COLUMN km_driven numeric GENERATED ALWAYS AS (CASE WHEN odometer_start IS NOT NULL AND odometer_end IS NOT NULL THEN odometer_end - odometer_start END) STORED,
  ADD CONSTRAINT driver_daily_receipts_odometer_check CHECK (odometer_start IS NULL OR odometer_end IS NULL OR odometer_end > odometer_start);

ALTER TABLE public.monthly_costs DROP CONSTRAINT monthly_costs_allocation_check;
UPDATE public.monthly_costs SET allocation = 'gelijk' WHERE allocation = 'uren';
ALTER TABLE public.monthly_costs ADD CONSTRAINT monthly_costs_allocation_check CHECK (allocation IN ('gelijk', 'km'));

DROP FUNCTION public.monthly_driver_cost_share(date);
CREATE FUNCTION public.monthly_driver_cost_share(p_month date)
RETURNS TABLE(driver_id uuid, shared_equal numeric, shared_km numeric, direct numeric, km_share numeric, km_fallback boolean, has_km_cost boolean, own_km numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
WITH participants AS (
 SELECT d.id, d.id = ANY(coalesce((SELECT s.driver_ids FROM cost_split_periods s WHERE s.start_month <= p_month AND (s.end_month IS NULL OR p_month <= s.end_month) ORDER BY s.start_month LIMIT 1), (SELECT array_agg(id) FROM drivers))) participating,
 coalesce((SELECT sum(r.km_driven) FROM driver_daily_receipts r WHERE r.driver_id=d.id AND r.date >= p_month AND r.date < p_month + interval '1 month'),0) km FROM drivers d
), totals AS (
 SELECT count(*) FILTER (WHERE participating) n, coalesce(sum(km) FILTER (WHERE participating),0) km FROM participants
), costs AS (
 SELECT coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='gelijk'),0) eq,
 coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='km'),0) variable,
 count(*) FILTER (WHERE driver_id IS NULL AND allocation='km') > 0 has_variable FROM monthly_costs WHERE month=p_month
), weights AS (
 SELECT p.id, p.km, CASE WHEN NOT p.participating THEN 0 WHEN t.km > 0 THEN p.km/t.km WHEN t.n > 0 THEN 1::numeric/t.n ELSE 0 END weight,
 CASE WHEN p.participating AND t.n > 0 THEN 1::numeric/t.n ELSE 0 END equal_weight, t.km<=0 fallback FROM participants p CROSS JOIN totals t
)
SELECT w.id,c.eq*w.equal_weight,c.variable*w.weight,
 coalesce((SELECT sum(amount) FROM monthly_costs mc WHERE mc.month=p_month AND mc.driver_id=w.id),0),w.weight,w.fallback,c.has_variable,w.km FROM weights w CROSS JOIN costs c;
$$;
REVOKE ALL ON FUNCTION public.monthly_driver_cost_share(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.monthly_driver_cost_share(date) TO service_role;

CREATE OR REPLACE FUNCTION public.driver_balance_data(p_driver_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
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
 'settings',(SELECT jsonb_build_object('exit_date',exit_date,'reference_start',reference_start,'reference_end',reference_end) FROM driver_balance_settings WHERE driver_id=p_driver_id));
$$;

CREATE OR REPLACE FUNCTION public.replace_monthly_costs(p_rows jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Alleen admins' USING ERRCODE='42501'; END IF;
 DELETE FROM monthly_costs WHERE month IN (SELECT DISTINCT (r->>'month')::date FROM jsonb_array_elements(p_rows) r);
 INSERT INTO monthly_costs(month,category,description,amount,driver_id,allocation,created_by)
 SELECT (r->>'month')::date,r->>'category',nullif(r->>'description',''),(r->>'amount')::numeric,nullif(r->>'driver_id','')::uuid,
 coalesce(nullif(r->>'allocation',''),CASE WHEN r->>'category' IN ('Brandstof/laden','Onderhoud') AND (r->>'month')::date >= date '2026-11-01' THEN 'km' ELSE 'gelijk' END),auth.uid() FROM jsonb_array_elements(p_rows) r;
 GET DIAGNOSTICS n=ROW_COUNT; RETURN n;
END $$;