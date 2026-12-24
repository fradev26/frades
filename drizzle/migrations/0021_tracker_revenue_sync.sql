-- Automatic Tracker revenue next to the manual external revenue. Synced lines are written only by the service role.
ALTER TABLE public.monthly_external_revenue
  ADD COLUMN sync_source text CHECK (sync_source IN ('apex_tracker')),
  ADD COLUMN external_id text,
  ADD CONSTRAINT external_revenue_sync_check CHECK ((sync_source IS NULL) = (external_id IS NULL)),
  ADD CONSTRAINT external_revenue_sync_key UNIQUE (sync_source, external_id);

DROP POLICY "Admins insert external revenue" ON public.monthly_external_revenue;
DROP POLICY "Admins update external revenue" ON public.monthly_external_revenue;
DROP POLICY "Admins delete external revenue" ON public.monthly_external_revenue;
CREATE POLICY "Admins insert external revenue" ON public.monthly_external_revenue FOR INSERT TO authenticated WITH CHECK (public.is_admin() AND sync_source IS NULL);
CREATE POLICY "Admins update external revenue" ON public.monthly_external_revenue FOR UPDATE TO authenticated USING (public.is_admin() AND sync_source IS NULL) WITH CHECK (public.is_admin() AND sync_source IS NULL);
CREATE POLICY "Admins delete external revenue" ON public.monthly_external_revenue FOR DELETE TO authenticated USING (public.is_admin() AND sync_source IS NULL);

-- Per source: the driver whose external revenue it is, and when it last came through.
CREATE TABLE public.revenue_syncs (
  source text PRIMARY KEY,
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  last_attempt_at timestamptz,
  last_success_at timestamptz,
  last_error text
);
ALTER TABLE public.revenue_syncs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.revenue_syncs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.revenue_syncs TO authenticated;
GRANT ALL ON public.revenue_syncs TO service_role;
CREATE POLICY "Admins read revenue syncs" ON public.revenue_syncs FOR SELECT TO authenticated USING (public.is_admin());
-- Same driver as the manual Tracker lines up to October 2026.
INSERT INTO public.revenue_syncs (source, driver_id)
SELECT 'apex_tracker', id FROM public.drivers WHERE id = 'a0c16ea6-969f-40a3-83e5-5247e4d5e375';

-- Shared key for the Tracker feed, generated here; the Tracker database only gets its SHA-256 hash.
CREATE TABLE public.integration_secrets (name text PRIMARY KEY, secret text NOT NULL);
ALTER TABLE public.integration_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.integration_secrets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.integration_secrets TO service_role;
INSERT INTO public.integration_secrets VALUES ('apex_tracker_revenue', encode(extensions.gen_random_bytes(32), 'hex'));

-- Replaces all synced Tracker lines from p_from on, in one transaction: an invoice that leaves the feed
-- also leaves the dashboard. Manual lines are never touched.
CREATE FUNCTION public.replace_tracker_revenue(p_from date, p_lines jsonb)
RETURNS integer LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE n integer; v_driver uuid;
BEGIN
  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'lines must be an array'; END IF;
  SELECT driver_id INTO STRICT v_driver FROM public.revenue_syncs WHERE source = 'apex_tracker' FOR UPDATE;
  DELETE FROM public.monthly_external_revenue a WHERE a.sync_source = 'apex_tracker' AND a.start_month >= p_from
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_lines) l WHERE l->>'external_id' = a.external_id);
  INSERT INTO public.monthly_external_revenue (start_month, end_month, driver_id, source, description, amount, sync_source, external_id)
  SELECT (l->>'month')::date, (l->>'month')::date, v_driver, 'Licenties & abonnementen', 'Apex Tracker · ' || (l->>'description'), (l->>'amount')::numeric, 'apex_tracker', l->>'external_id'
  FROM jsonb_array_elements(p_lines) l
  ON CONFLICT (sync_source, external_id) DO UPDATE SET start_month = excluded.start_month, end_month = excluded.end_month, description = excluded.description, amount = excluded.amount;
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.revenue_syncs SET last_attempt_at = now(), last_success_at = now(), last_error = NULL WHERE source = 'apex_tracker';
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.replace_tracker_revenue(date, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_tracker_revenue(date, jsonb) TO service_role;

SELECT cron.schedule('sync-tracker-revenue-hourly', '20 * * * *', $cron$
  SELECT net.http_post(
    url := 'https://tvhemnuiphhjlzfvsbsz.supabase.co/functions/v1/sync-tracker-revenue',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sync-key', s.secret),
    body := '{}'::jsonb)
  FROM public.integration_secrets s WHERE s.name = 'apex_tracker_revenue'
$cron$);
