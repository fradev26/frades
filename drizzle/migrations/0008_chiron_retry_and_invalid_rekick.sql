CREATE OR REPLACE FUNCTION public.chiron_retry_outbox(p_outbox_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  r public.chiron_outbox%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Alleen admins mogen Chiron-berichten opnieuw versturen' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO r FROM public.chiron_outbox WHERE id = p_outbox_id FOR UPDATE;
  IF r.id IS NULL THEN
    RAISE EXCEPTION 'Wachtrij-rij niet gevonden' USING ERRCODE = 'P0002';
  END IF;
  IF r.status NOT IN ('invalid', 'rejected', 'pending') THEN
    RAISE EXCEPTION 'Opnieuw versturen niet mogelijk bij status %', r.status USING ERRCODE = '22023';
  END IF;

  IF r.status = 'rejected' THEN
    UPDATE public.chiron_outbox
       SET status = 'pending', next_attempt_at = now(), request_body = NULL, payload = NULL
     WHERE id = r.id;
  ELSE
    UPDATE public.chiron_outbox
       SET status = 'pending', next_attempt_at = now()
     WHERE id = r.id;
  END IF;

  BEGIN
    PERFORM public.chiron_dispatch_kick();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'chiron_retry_outbox kick fout: %', SQLERRM;
  END;

  RETURN jsonb_build_object('id', r.id, 'previous_status', r.status, 'status', 'pending');
END;
$$;

REVOKE ALL ON FUNCTION public.chiron_retry_outbox(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chiron_retry_outbox(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.chiron_rekick_invalid_on_ride_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  n integer;
BEGIN
  BEGIN
    IF NEW.actual_distance_km IS DISTINCT FROM OLD.actual_distance_km
       OR NEW.started_at IS DISTINCT FROM OLD.started_at
       OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
       OR NEW.actual_start_lat IS DISTINCT FROM OLD.actual_start_lat
       OR NEW.actual_start_lng IS DISTINCT FROM OLD.actual_start_lng
       OR NEW.actual_end_lat IS DISTINCT FROM OLD.actual_end_lat
       OR NEW.actual_end_lng IS DISTINCT FROM OLD.actual_end_lng
       OR NEW.pickup_lat IS DISTINCT FROM OLD.pickup_lat
       OR NEW.pickup_lng IS DISTINCT FROM OLD.pickup_lng
       OR NEW.dropoff_lat IS DISTINCT FROM OLD.dropoff_lat
       OR NEW.dropoff_lng IS DISTINCT FROM OLD.dropoff_lng
       OR NEW.price IS DISTINCT FROM OLD.price THEN
      UPDATE public.chiron_outbox
         SET next_attempt_at = now()
       WHERE ride_id = NEW.id AND status = 'invalid';
      GET DIAGNOSTICS n = ROW_COUNT;
      IF n > 0 THEN
        PERFORM public.chiron_dispatch_kick();
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'chiron_rekick_invalid_on_ride_update fout voor rit %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.chiron_rekick_invalid_on_ride_update() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_chiron_rekick_invalid
  AFTER UPDATE ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.chiron_rekick_invalid_on_ride_update();