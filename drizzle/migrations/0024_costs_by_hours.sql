-- Verdeling 'uren': naar gewerkte uren op de dagontvangsten, voor maanden met onvolledige km. shared_km bevat km- en urenkosten samen.
ALTER TABLE public.monthly_costs DROP CONSTRAINT monthly_costs_allocation_check;
ALTER TABLE public.monthly_costs ADD CONSTRAINT monthly_costs_allocation_check CHECK (allocation IN ('gelijk', 'km', 'wagen', 'uren'));

CREATE OR REPLACE FUNCTION public.monthly_driver_cost_share(p_month date)
 RETURNS TABLE(driver_id uuid, shared_equal numeric, shared_km numeric, direct numeric, km_share numeric, km_fallback boolean, has_km_cost boolean, own_km numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH period AS (
 SELECT s.driver_ids, s.car_base_driver_id FROM cost_split_periods s WHERE s.start_month <= p_month AND (s.end_month IS NULL OR p_month <= s.end_month) ORDER BY s.start_month LIMIT 1
), participants AS (
 SELECT d.id, d.id = ANY(coalesce((SELECT driver_ids FROM period), (SELECT array_agg(id) FROM drivers))) participating,
 coalesce(d.id = (SELECT car_base_driver_id FROM period), false) base,
 coalesce((SELECT sum(r.km_driven) FROM driver_daily_receipts r WHERE r.driver_id=d.id AND r.date >= p_month AND r.date < p_month + interval '1 month'),0) km,
 coalesce((SELECT sum(r.hours_worked) FROM driver_daily_receipts r WHERE r.driver_id=d.id AND r.date >= p_month AND r.date < p_month + interval '1 month'),0)::numeric hours,
 EXISTS (SELECT 1 FROM driver_daily_receipts r WHERE r.driver_id=d.id AND r.date >= p_month AND r.date < p_month + interval '1 month' AND (r.amount > 0 OR r.km_driven > 0))
 OR EXISTS (SELECT 1 FROM rides x WHERE x.driver_id=d.id AND x.status='completed'
  AND (x.pickup_time AT TIME ZONE 'Europe/Brussels') - interval '4 hours' >= p_month
  AND (x.pickup_time AT TIME ZONE 'Europe/Brussels') - interval '4 hours' < p_month + interval '1 month') drove
 FROM drivers d
), totals AS (
 SELECT count(*) FILTER (WHERE participating) n, count(*) FILTER (WHERE participating AND drove) n_drove,
 count(*) FILTER (WHERE participating AND (drove OR base)) n_car, coalesce(sum(km) FILTER (WHERE participating),0) km, coalesce(sum(hours) FILTER (WHERE participating),0) hours FROM participants
), costs AS (
 SELECT coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='gelijk'),0) eq,
 coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='wagen'),0) car,
 coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='km'),0) variable,
 coalesce(sum(amount) FILTER (WHERE driver_id IS NULL AND allocation='uren'),0) by_hours,
 count(*) FILTER (WHERE driver_id IS NULL AND allocation IN ('km','uren')) > 0 has_variable FROM monthly_costs WHERE month=p_month
), weights AS (
 SELECT p.id, p.km, p.hours, p.participating, t.km total_km, t.hours total_hours,
 CASE WHEN p.participating AND t.n > 0 THEN 1::numeric/t.n ELSE 0 END equal_weight,
 CASE WHEN NOT p.participating THEN 0
  WHEN t.n_car > 0 THEN CASE WHEN p.drove OR p.base THEN 1::numeric/t.n_car ELSE 0 END
  ELSE 1::numeric/t.n END car_weight,
 CASE WHEN NOT p.participating THEN 0
  WHEN t.n_drove > 0 THEN CASE WHEN p.drove THEN 1::numeric/t.n_drove ELSE 0 END
  WHEN t.n_car > 0 THEN CASE WHEN p.base THEN 1 ELSE 0 END
  ELSE 1::numeric/t.n END fallback_weight
 FROM participants p CROSS JOIN totals t
), shares AS (
 SELECT w.*, CASE WHEN NOT w.participating THEN 0 WHEN w.total_km > 0 THEN w.km/w.total_km ELSE w.fallback_weight END km_weight,
 CASE WHEN NOT w.participating THEN 0 WHEN w.total_hours > 0 THEN w.hours/w.total_hours ELSE w.fallback_weight END hours_weight FROM weights w
)
SELECT w.id, c.eq*w.equal_weight + c.car*w.car_weight, c.variable*w.km_weight + c.by_hours*w.hours_weight,
 coalesce((SELECT sum(amount) FROM monthly_costs mc WHERE mc.month=p_month AND mc.driver_id=w.id),0), CASE WHEN c.variable + c.by_hours > 0 THEN (c.variable*w.km_weight + c.by_hours*w.hours_weight)/(c.variable + c.by_hours) ELSE w.km_weight END,
 w.total_km <= 0, c.has_variable, w.km FROM shares w CROSS JOIN costs c;
$function$;

UPDATE public.monthly_costs SET allocation = 'uren'
 WHERE month = date '2026-11-01' AND allocation = 'km' AND driver_id IS NULL;
