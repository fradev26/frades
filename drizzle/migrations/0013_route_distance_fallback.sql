ALTER TABLE public.rides DROP CONSTRAINT IF EXISTS rides_distance_source_check;
ALTER TABLE public.rides ADD CONSTRAINT rides_distance_source_check CHECK (distance_source = ANY (ARRAY['gps'::text, 'manual'::text, 'admin'::text, 'route'::text]));

CREATE OR REPLACE FUNCTION public.fill_gps_distance_on_complete()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  res jsonb;
  becomes_completed boolean;
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      becomes_completed := NEW.status = 'completed'::ride_status;
    ELSE
      becomes_completed := NEW.status = 'completed'::ride_status AND OLD.status IS DISTINCT FROM NEW.status;
    END IF;

    IF becomes_completed AND NEW.actual_distance_km IS NULL THEN
      IF TG_OP = 'UPDATE' THEN
        res := public.ride_gps_distance_calc(NEW.id, NEW.started_at, COALESCE(NEW.completed_at, now()));
        IF (res->>'valid')::boolean THEN
          NEW.actual_distance_km := (res->>'km')::numeric;
          NEW.distance_source := 'gps';
        END IF;
      END IF;
      -- Fallback: geplande routeafstand (bron 'route')
      IF NEW.actual_distance_km IS NULL AND COALESCE(NEW.estimated_distance_km, 0) > 0 THEN
        NEW.actual_distance_km := NEW.estimated_distance_km;
        NEW.distance_source := 'route';
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'fill_gps_distance_on_complete fout voor rit %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_fill_gps_distance ON public.rides;
CREATE TRIGGER trg_fill_gps_distance BEFORE INSERT OR UPDATE ON public.rides
FOR EACH ROW EXECUTE FUNCTION public.fill_gps_distance_on_complete();