ALTER TABLE public.chiron_settings
  ADD CONSTRAINT chiron_settings_no_outbox_acceptance
  CHECK (NOT (sender_mode = 'outbox' AND outbox_environment = 'acceptance'));

ALTER TABLE public.chiron_outbox ADD COLUMN request_body text NULL;

CREATE OR REPLACE FUNCTION public.claim_chiron_outbox(p_limit integer)
 RETURNS SETOF public.chiron_outbox
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  WITH c AS (
    SELECT o.id
    FROM public.chiron_outbox o
    WHERE (
        (o.status IN ('pending','invalid') AND o.next_attempt_at <= now())
        OR (o.status = 'sending' AND o.updated_at < now() - interval '5 minutes')
      )
      AND (
        o.event_type = 'vertrek'
        OR EXISTS (
          SELECT 1 FROM public.chiron_outbox v
          WHERE v.ride_id = o.ride_id AND v.event_type = 'vertrek'
            AND v.status IN ('sent','sent_with_warnings','rejected','expired')
        )
      )
    ORDER BY o.created_at
    LIMIT GREATEST(p_limit, 0)
    FOR UPDATE OF o SKIP LOCKED
  )
  UPDATE public.chiron_outbox t
     SET status = 'sending'
    FROM c
   WHERE t.id = c.id
  RETURNING t.*;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_chiron_outbox(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_chiron_outbox(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.enqueue_chiron_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  make_vertrek boolean := false;
  make_aankomst boolean := false;
  mode_val text;
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      IF NEW.status = 'in_progress'::ride_status THEN
        make_vertrek := true;
      ELSIF NEW.status = 'completed'::ride_status THEN
        make_vertrek := true; make_aankomst := true;
      END IF;
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
      IF NEW.status = 'in_progress'::ride_status THEN
        make_vertrek := true;
      ELSIF NEW.status = 'completed'::ride_status THEN
        make_vertrek := true; make_aankomst := true;
      END IF;
    END IF;

    IF make_vertrek THEN
      INSERT INTO public.chiron_outbox (ride_id, event_type, event_at, deadline_at)
      VALUES (NEW.id, 'vertrek', NEW.started_at, coalesce(NEW.started_at, now()) + interval '5 days')
      ON CONFLICT (ride_id, event_type) DO NOTHING;
    END IF;
    IF make_aankomst THEN
      INSERT INTO public.chiron_outbox (ride_id, event_type, event_at, deadline_at)
      VALUES (NEW.id, 'aankomst', NEW.completed_at, coalesce(NEW.completed_at, now()) + interval '5 days')
      ON CONFLICT (ride_id, event_type) DO NOTHING;
    END IF;

    IF make_vertrek OR make_aankomst THEN
      SELECT sender_mode INTO mode_val FROM public.chiron_settings WHERE id = 1;
      IF mode_val = 'outbox' THEN
        PERFORM public.chiron_dispatch_kick();
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'enqueue_chiron_event fout voor rit %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  END;
  RETURN NEW;
END;
$function$;