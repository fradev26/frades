CREATE TABLE public.chiron_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES public.rides(id) ON DELETE RESTRICT,
  event_type text NOT NULL CHECK (event_type IN ('vertrek','aankomst')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','sent_with_warnings','rejected','invalid','expired')),
  payload jsonb NULL,
  broncreatiedatum timestamptz NOT NULL DEFAULT now(),
  event_at timestamptz NULL,
  deadline_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_error_code text NULL,
  last_error_message text NULL,
  last_http_status integer NULL,
  sent_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chiron_outbox_ride_event_unique UNIQUE (ride_id, event_type)
);
CREATE INDEX idx_chiron_outbox_status_next ON public.chiron_outbox (status, next_attempt_at);

GRANT SELECT ON public.chiron_outbox TO authenticated;
GRANT ALL ON public.chiron_outbox TO service_role;
ALTER TABLE public.chiron_outbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view chiron outbox" ON public.chiron_outbox
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE TRIGGER update_chiron_outbox_updated_at
  BEFORE UPDATE ON public.chiron_outbox
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.prevent_broncreatiedatum_change()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.broncreatiedatum IS DISTINCT FROM OLD.broncreatiedatum THEN
    RAISE EXCEPTION 'broncreatiedatum mag niet gewijzigd worden (outbox %)', OLD.id;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_prevent_broncreatiedatum_change
  BEFORE UPDATE ON public.chiron_outbox
  FOR EACH ROW EXECUTE FUNCTION public.prevent_broncreatiedatum_change();

CREATE TABLE public.chiron_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  outbox_id uuid NOT NULL REFERENCES public.chiron_outbox(id) ON DELETE RESTRICT,
  ride_id uuid NOT NULL,
  event_type text NOT NULL,
  request_payload jsonb,
  response_payload jsonb,
  http_status integer,
  error_codes text[],
  error_message text,
  environment text,
  duration_ms integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_chiron_attempts_ride_event ON public.chiron_attempts (ride_id, event_type);

GRANT SELECT ON public.chiron_attempts TO authenticated;
GRANT ALL ON public.chiron_attempts TO service_role;
ALTER TABLE public.chiron_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view chiron attempts" ON public.chiron_attempts
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.enqueue_chiron_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  make_vertrek boolean := false;
  make_aankomst boolean := false;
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
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'enqueue_chiron_event fout voor rit %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  END;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enqueue_chiron_event
  AFTER INSERT OR UPDATE OF status ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.enqueue_chiron_event();