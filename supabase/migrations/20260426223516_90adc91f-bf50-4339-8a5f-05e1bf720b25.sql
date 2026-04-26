
-- 1) Make the revenue_daily trigger resilient to a missing completed_at
CREATE OR REPLACE FUNCTION public.update_revenue_daily()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  ride_date DATE;
  driver_uuid UUID;
  ride_price DECIMAL(10,2);
  payment_type TEXT;
  driver_key TEXT;
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    ride_date := DATE(COALESCE(NEW.completed_at, NEW.pickup_time, now()));
    driver_uuid := NEW.driver_id;
    ride_price := COALESCE(NEW.price, 0);
    payment_type := COALESCE(NEW.payment_method::TEXT, 'unknown');
    driver_key := COALESCE(driver_uuid::TEXT, 'unassigned');

    INSERT INTO public.revenue_daily (date, total_revenue, ride_count, driver_breakdown, payment_method_breakdown)
    VALUES (
      ride_date,
      ride_price,
      1,
      jsonb_build_object(driver_key, jsonb_build_object('revenue', ride_price, 'count', 1)),
      jsonb_build_object(payment_type, jsonb_build_object('revenue', ride_price, 'count', 1))
    )
    ON CONFLICT (date) DO UPDATE SET
      total_revenue = revenue_daily.total_revenue + ride_price,
      ride_count = revenue_daily.ride_count + 1,
      driver_breakdown = (
        SELECT jsonb_object_agg(
          key,
          CASE
            WHEN key = driver_key THEN
              jsonb_build_object(
                'revenue', COALESCE((value->>'revenue')::DECIMAL, 0) + ride_price,
                'count', COALESCE((value->>'count')::INTEGER, 0) + 1
              )
            ELSE value
          END
        )
        FROM jsonb_each(
          CASE
            WHEN revenue_daily.driver_breakdown ? driver_key
            THEN revenue_daily.driver_breakdown
            ELSE revenue_daily.driver_breakdown || jsonb_build_object(driver_key, jsonb_build_object('revenue', 0, 'count', 0))
          END
        )
      ),
      payment_method_breakdown = (
        SELECT jsonb_object_agg(
          key,
          CASE
            WHEN key = payment_type THEN
              jsonb_build_object(
                'revenue', COALESCE((value->>'revenue')::DECIMAL, 0) + ride_price,
                'count', COALESCE((value->>'count')::INTEGER, 0) + 1
              )
            ELSE value
          END
        )
        FROM jsonb_each(
          CASE
            WHEN revenue_daily.payment_method_breakdown ? payment_type
            THEN revenue_daily.payment_method_breakdown
            ELSE revenue_daily.payment_method_breakdown || jsonb_build_object(payment_type, jsonb_build_object('revenue', 0, 'count', 0))
          END
        )
      ),
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$function$;

-- 2) Auto-fill completed_at when ride transitions to completed
CREATE OR REPLACE FUNCTION public.set_completed_at_on_complete()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') AND NEW.completed_at IS NULL THEN
    NEW.completed_at := now();
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_set_completed_at ON public.rides;
CREATE TRIGGER trg_set_completed_at
BEFORE UPDATE ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.set_completed_at_on_complete();
