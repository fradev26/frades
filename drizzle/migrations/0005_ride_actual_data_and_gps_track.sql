ALTER TABLE public.rides
  ADD COLUMN actual_start_lat numeric NULL,
  ADD COLUMN actual_start_lng numeric NULL,
  ADD COLUMN actual_end_lat numeric NULL,
  ADD COLUMN actual_end_lng numeric NULL,
  ADD COLUMN actual_distance_km numeric NULL,
  ADD COLUMN distance_source text NULL CHECK (distance_source IN ('gps','manual','admin')),
  ADD COLUMN time_source text NULL CHECK (time_source IN ('app','manual','admin'));

CREATE TABLE public.ride_track_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  lat numeric NOT NULL,
  lng numeric NOT NULL,
  accuracy_m numeric NULL,
  recorded_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ride_track_points_ride_time ON public.ride_track_points (ride_id, recorded_at);
GRANT SELECT, INSERT ON public.ride_track_points TO authenticated;
GRANT ALL ON public.ride_track_points TO service_role;
ALTER TABLE public.ride_track_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Drivers insert track points for own active ride" ON public.ride_track_points
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.rides r
    WHERE r.id = ride_id AND r.driver_id = public.get_driver_id() AND r.status = 'in_progress'::ride_status
  ));
CREATE POLICY "Admins read track points" ON public.ride_track_points
  FOR SELECT TO authenticated USING (public.is_admin());

-- Internal calculator (no auth check; not callable by clients)
CREATE OR REPLACE FUNCTION public.ride_gps_distance_calc(p_ride_id uuid, p_started_at timestamptz, p_end_at timestamptz)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  pt record;
  prev_lat float8; prev_lng float8; prev_t timestamptz;
  first_lat float8; first_lng float8; first_t timestamptz;
  n int := 0;
  total float8 := 0;
  seg float8; dt float8;
  max_gap float8 := 0;
  straight float8;
  span float8; coverage float8;
  reason text := 'ok';
  valid boolean := true;
BEGIN
  FOR pt IN
    SELECT lat::float8 AS lat, lng::float8 AS lng, recorded_at
    FROM public.ride_track_points
    WHERE ride_id = p_ride_id AND accuracy_m IS NOT NULL AND accuracy_m <= 50
    ORDER BY recorded_at
  LOOP
    IF n = 0 THEN
      first_lat := pt.lat; first_lng := pt.lng; first_t := pt.recorded_at;
      prev_lat := pt.lat; prev_lng := pt.lng; prev_t := pt.recorded_at;
      n := 1;
      CONTINUE;
    END IF;
    dt := EXTRACT(EPOCH FROM (pt.recorded_at - prev_t));
    seg := 2 * 6371.0 * asin(sqrt(
      power(sin(radians(pt.lat - prev_lat) / 2), 2) +
      cos(radians(prev_lat)) * cos(radians(pt.lat)) * power(sin(radians(pt.lng - prev_lng) / 2), 2)
    ));
    -- ignore jumps implying > 200 km/h
    IF dt <= 0 OR (seg / (dt / 3600.0)) > 200 THEN
      CONTINUE;
    END IF;
    IF dt > max_gap THEN max_gap := dt; END IF;
    total := total + seg;
    prev_lat := pt.lat; prev_lng := pt.lng; prev_t := pt.recorded_at;
    n := n + 1;
  END LOOP;

  IF n < 5 THEN
    RETURN jsonb_build_object('km', round(total::numeric, 3), 'valid', false, 'reason', 'Te weinig GPS-punten', 'points', n);
  END IF;

  straight := 2 * 6371.0 * asin(sqrt(
    power(sin(radians(prev_lat - first_lat) / 2), 2) +
    cos(radians(first_lat)) * cos(radians(prev_lat)) * power(sin(radians(prev_lng - first_lng) / 2), 2)
  ));
  span := EXTRACT(EPOCH FROM (COALESCE(p_end_at, now()) - p_started_at));
  coverage := CASE WHEN span IS NULL OR span <= 0 THEN 0 ELSE EXTRACT(EPOCH FROM (prev_t - first_t)) / span END;

  IF max_gap > 180 THEN valid := false; reason := 'Gat in GPS-gegevens groter dan 3 minuten';
  ELSIF p_started_at IS NULL THEN valid := false; reason := 'Vertrektijdstip ontbreekt';
  ELSIF coverage < 0.8 THEN valid := false; reason := 'GPS dekt minder dan 80% van de rit';
  ELSIF total + 1e-9 < straight THEN valid := false; reason := 'Afstand kleiner dan rechte lijn';
  END IF;

  RETURN jsonb_build_object('km', round(total::numeric, 3), 'valid', valid, 'reason', reason, 'points', n);
END;
$$;
REVOKE ALL ON FUNCTION public.ride_gps_distance_calc(uuid, timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ride_gps_distance_calc(uuid, timestamptz, timestamptz) TO service_role;

-- Public wrapper: own ride (driver) or admin
CREATE OR REPLACE FUNCTION public.ride_gps_distance(p_ride_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  r record;
BEGIN
  SELECT id, driver_id, started_at, completed_at INTO r FROM public.rides WHERE id = p_ride_id;
  IF r.id IS NULL THEN
    RETURN jsonb_build_object('km', 0, 'valid', false, 'reason', 'Rit niet gevonden', 'points', 0);
  END IF;
  IF NOT (public.is_admin() OR (r.driver_id IS NOT NULL AND r.driver_id = public.get_driver_id())) THEN
    RAISE EXCEPTION 'Geen toegang tot deze rit' USING ERRCODE = '42501';
  END IF;
  RETURN public.ride_gps_distance_calc(r.id, r.started_at, r.completed_at);
END;
$$;
REVOKE ALL ON FUNCTION public.ride_gps_distance(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ride_gps_distance(uuid) TO authenticated, service_role;

-- BEFORE UPDATE: fill GPS distance on completion when not provided
CREATE OR REPLACE FUNCTION public.fill_gps_distance_on_complete()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  res jsonb;
BEGIN
  BEGIN
    IF NEW.status = 'completed'::ride_status
       AND OLD.status IS DISTINCT FROM NEW.status
       AND NEW.actual_distance_km IS NULL THEN
      res := public.ride_gps_distance_calc(NEW.id, NEW.started_at, COALESCE(NEW.completed_at, now()));
      IF (res->>'valid')::boolean THEN
        NEW.actual_distance_km := (res->>'km')::numeric;
        NEW.distance_source := 'gps';
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'fill_gps_distance_on_complete fout voor rit %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_fill_gps_distance
  BEFORE UPDATE OF status ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.fill_gps_distance_on_complete();