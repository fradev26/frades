-- Vaste wagenkosten ('wagen'): gelijk verdeeld over de deelnemers die in die maand gereden hebben.
-- Gereden = km, een dagontvangst of een voltooide rit. Reed niemand, dan delen alle deelnemers gelijk.
ALTER TABLE public.monthly_costs DROP CONSTRAINT monthly_costs_allocation_check;
ALTER TABLE public.monthly_costs ADD CONSTRAINT monthly_costs_allocation_check CHECK (allocation IN ('gelijk', 'km', 'wagen'));

CREATE OR REPLACE FUNCTION public.monthly_driver_cost_share(p_month date)
 RETURNS TABLE(driver_id uuid, shared_equal numeric, shared_km numeric, direct numeric, km_share numeric, km_fallback boolean, has_km_cost boolean, own_km numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH participants AS (
 SELECT d.id, d.id = ANY(coalesce((SELECT s.driver_ids FROM cost_split_periods s WHERE s.start_month <= p_month AND (s.end_month IS NULL OR p_month <= s.end_month) ORDER BY s.start_month LIMIT 1), (SELECT array_agg(id) FROM drivers))) participating,
 coalesce((SELECT sum(r.km_driven) FROM driver_daily_receipts r WHERE r.driver_id=d.id AND r.date >= p_month AND r.date < p_month + interval '1 month'),0) km,
 EXISTS (SELECT 1 FROM driver_daily_receipts r WHERE r.driver_id=d.id AND r.date >= p_month AND r.date < p_month + interval '1 month' AND (r.amount > 0 OR r.km_driven > 0))
 OR EXISTS (SELECT 1 FROM rides x WHERE x.driver_id=d.id AND x.status='completed'
  AND (x.pickup_time AT TIME ZONE 'Europe/Brussels') - interval '4 hours' >= p_month
  AND (x.pickup_time AT TIME ZONE 'Europe/Brussels') - interval '4 hours' < p_month + interval '1 month') drove
 FROM drivers d
), totals AS (
 SELECT count(*) FILTER (WHERE participating) n, count(*) FILTER (WHERE participating AND drove) n_drove, coalesce(sum(km) FILTER (WHERE participating),0) km FROM participants
), costs AS (
 SELECT coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='gelijk'),0) eq,
 coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='wagen'),0) car,
 coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='km'),0) variable,
 count(*) FILTER (WHERE driver_id IS NULL AND allocation='km') > 0 has_variable FROM monthly_costs WHERE month=p_month
), base AS (
 SELECT p.id, p.km, p.participating, t.km total_km,
 CASE WHEN p.participating AND t.n > 0 THEN 1::numeric/t.n ELSE 0 END equal_weight,
 CASE WHEN NOT p.participating THEN 0 WHEN t.n_drove > 0 THEN CASE WHEN p.drove THEN 1::numeric/t.n_drove ELSE 0 END WHEN t.n > 0 THEN 1::numeric/t.n ELSE 0 END car_weight
 FROM participants p CROSS JOIN totals t
), weights AS (
 SELECT b.*, CASE WHEN NOT b.participating THEN 0 WHEN b.total_km > 0 THEN b.km/b.total_km ELSE b.car_weight END weight FROM base b
)
SELECT w.id, c.eq*w.equal_weight + c.car*w.car_weight, c.variable*w.weight,
 coalesce((SELECT sum(amount) FROM monthly_costs mc WHERE mc.month=p_month AND mc.driver_id=w.id),0), w.weight, w.total_km<=0, c.has_variable, w.km FROM weights w CROSS JOIN costs c;
$function$;

UPDATE public.monthly_costs SET allocation = 'wagen'
 WHERE month = date '2026-12-01' AND driver_id IS NULL
 AND (category = 'Leasing/afbetaling wagen' OR (category = 'Verzekering' AND description = 'KBC autoverzekering taxi'));
