-- 1. Logtabel
CREATE TABLE public.chiron_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ride_id UUID NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('vertrek', 'aankomst')),
  request_payload JSONB,
  response_payload JSONB,
  http_status INTEGER,
  success BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chiron_logs ENABLE ROW LEVEL SECURITY;

-- Alleen admins lezen
CREATE POLICY "Admins can view chiron logs"
ON public.chiron_logs
FOR SELECT
TO authenticated
USING (is_admin());

-- Service role schrijft (via edge function); admins kunnen ook beheren
CREATE POLICY "Admins can manage chiron logs"
ON public.chiron_logs
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Indexes voor lookups
CREATE INDEX idx_chiron_logs_ride_id ON public.chiron_logs(ride_id);
CREATE INDEX idx_chiron_logs_created_at ON public.chiron_logs(created_at DESC);

-- Idempotentie: 1 succesvol bericht per (ride, event_type)
CREATE UNIQUE INDEX idx_chiron_logs_unique_success
ON public.chiron_logs(ride_id, event_type)
WHERE success = true;

-- 2. Trigger function die edge function aanroept
CREATE OR REPLACE FUNCTION public.notify_chiron_ride()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  function_url TEXT;
  anon_key TEXT;
  event_type_val TEXT;
BEGIN
  function_url := 'https://tvhemnuiphhjlzfvsbsz.supabase.co/functions/v1/send-chiron-ride';
  anon_key := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR2aGVtbnVpcGhoamx6ZnZzYnN6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNDM5MTgsImV4cCI6MjA4NTcxOTkxOH0.8Z0KjCX_8qDiWCHLy4hc1oopK39vgXyz3Qmq4wxtjdQ';

  -- Bepaal welk event verstuurd moet worden
  IF NEW.status = 'in_progress'::ride_status
     AND (OLD.status IS NULL OR OLD.status != 'in_progress'::ride_status) THEN
    event_type_val := 'vertrek';
  ELSIF NEW.status = 'completed'::ride_status
        AND (OLD.status IS NULL OR OLD.status != 'completed'::ride_status) THEN
    event_type_val := 'aankomst';
  ELSE
    RETURN NEW;
  END IF;

  -- Async POST naar edge function (non-blocking)
  PERFORM net.http_post(
    url := function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || anon_key
    ),
    body := jsonb_build_object(
      'ride_id', NEW.id::text,
      'event_type', event_type_val
    )
  );

  RETURN NEW;
END;
$$;

-- 3. Trigger op rides
DROP TRIGGER IF EXISTS trg_notify_chiron_ride ON public.rides;
CREATE TRIGGER trg_notify_chiron_ride
AFTER UPDATE OF status ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.notify_chiron_ride();