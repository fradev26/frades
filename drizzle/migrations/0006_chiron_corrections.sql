CREATE TABLE public.chiron_corrections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES public.rides(id) ON DELETE RESTRICT,
  event_type text NOT NULL CHECK (event_type IN ('vertrek','aankomst')),
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 10),
  requested_by uuid NOT NULL,
  request_body text,
  http_status integer,
  response jsonb,
  codes text[],
  outcome text,
  environment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chiron_corrections_ride_idx ON public.chiron_corrections (ride_id, created_at DESC);
GRANT SELECT ON public.chiron_corrections TO authenticated;
GRANT ALL ON public.chiron_corrections TO service_role;
ALTER TABLE public.chiron_corrections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lezen correcties" ON public.chiron_corrections FOR SELECT TO authenticated USING (public.is_admin());