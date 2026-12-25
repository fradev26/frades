-- Wie de APEX-omzet gerealiseerd heeft: telt mee als externe omzet in het saldo van die chauffeur. Leeg = enkel bedrijf.
ALTER TABLE public.apex_revenue ADD COLUMN driver_id uuid REFERENCES public.drivers(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.driver_balance_data(p_driver_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 WITH cm AS (SELECT DISTINCT month FROM monthly_costs),
 months AS (
 SELECT to_char(cm.month,'YYYY-MM') m, s.shared_equal+s.shared_km shared,s.shared_equal,s.shared_km,s.direct,s.km_share,s.km_fallback,s.has_km_cost,s.own_km
 FROM cm CROSS JOIN LATERAL public.monthly_driver_cost_share(cm.month) s WHERE s.driver_id=p_driver_id
 ),
 ext AS (
 SELECT m, sum(amount) amount FROM (
 SELECT to_char(g,'YYYY-MM') m, e.amount/(SELECT count(*) FROM generate_series(e.start_month,e.end_month,interval '1 month')) amount
 FROM monthly_external_revenue e,generate_series(e.start_month,e.end_month,interval '1 month') g WHERE e.driver_id=p_driver_id
 UNION ALL
 SELECT to_char(a.month,'YYYY-MM'), a.amount FROM apex_revenue a WHERE a.driver_id=p_driver_id
 ) x GROUP BY m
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
