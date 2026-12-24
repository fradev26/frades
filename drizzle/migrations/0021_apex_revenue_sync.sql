-- Automatic APEX revenue next to the manual lines. Synced lines are written only by the service role.
ALTER TABLE public.apex_revenue
  ADD COLUMN source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'apex_tracker')),
  ADD COLUMN external_id text,
  ADD CONSTRAINT apex_revenue_external_id_check CHECK ((source = 'manual') = (external_id IS NULL)),
  ADD CONSTRAINT apex_revenue_source_external_id_key UNIQUE (source, external_id);

DROP POLICY "Admins insert apex revenue" ON public.apex_revenue;
DROP POLICY "Admins update apex revenue" ON public.apex_revenue;
DROP POLICY "Admins delete apex revenue" ON public.apex_revenue;
CREATE POLICY "Admins insert apex revenue" ON public.apex_revenue FOR INSERT TO authenticated WITH CHECK (public.is_admin() AND source = 'manual');
CREATE POLICY "Admins update apex revenue" ON public.apex_revenue FOR UPDATE TO authenticated USING (public.is_admin() AND source = 'manual') WITH CHECK (public.is_admin() AND source = 'manual');
CREATE POLICY "Admins delete apex revenue" ON public.apex_revenue FOR DELETE TO authenticated USING (public.is_admin() AND source = 'manual');

-- When each source last came through, so the dashboard can show a stale or failing link.
CREATE TABLE public.revenue_sync_status (
  source text PRIMARY KEY,
  last_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_success_at timestamptz,
  last_error text
);
ALTER TABLE public.revenue_sync_status ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.revenue_sync_status FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.revenue_sync_status TO authenticated;
GRANT ALL ON public.revenue_sync_status TO service_role;
CREATE POLICY "Admins read revenue sync status" ON public.revenue_sync_status FOR SELECT TO authenticated USING (public.is_admin());

-- Shared key for the Tracker feed, generated here; the Tracker database only gets its SHA-256 hash.
CREATE TABLE public.integration_secrets (name text PRIMARY KEY, secret text NOT NULL);
ALTER TABLE public.integration_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.integration_secrets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.integration_secrets TO service_role;
INSERT INTO public.integration_secrets VALUES ('apex_tracker_revenue', encode(extensions.gen_random_bytes(32), 'hex'));

-- Replaces all synced lines of the Tracker from p_from on, in one transaction: a cancelled or refunded
-- invoice that leaves the feed also leaves the dashboard. Manual lines are never touched.
CREATE FUNCTION public.replace_tracker_revenue(p_from date, p_lines jsonb)
RETURNS integer LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE n integer;
BEGIN
  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'lines must be an array'; END IF;
  DELETE FROM public.apex_revenue a WHERE a.source = 'apex_tracker' AND a.month >= p_from
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_lines) l WHERE l->>'external_id' = a.external_id);
  INSERT INTO public.apex_revenue (month, brand, description, amount, source, external_id)
  SELECT (l->>'month')::date, 'Tracker', l->>'description', (l->>'amount')::numeric, 'apex_tracker', l->>'external_id'
  FROM jsonb_array_elements(p_lines) l
  ON CONFLICT (source, external_id) DO UPDATE SET month = excluded.month, description = excluded.description, amount = excluded.amount;
  GET DIAGNOSTICS n = ROW_COUNT;
  INSERT INTO public.revenue_sync_status VALUES ('apex_tracker', now(), now(), NULL)
  ON CONFLICT (source) DO UPDATE SET last_attempt_at = now(), last_success_at = now(), last_error = NULL;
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
