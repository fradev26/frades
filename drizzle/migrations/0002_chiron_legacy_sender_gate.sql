CREATE OR REPLACE FUNCTION public.chiron_legacy_sender_enabled()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT COALESCE((SELECT sender_mode FROM public.chiron_settings WHERE id = 1), 'legacy') = 'legacy'
$$;
REVOKE ALL ON FUNCTION public.chiron_legacy_sender_enabled() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_chiron_ride ON public.rides;
CREATE TRIGGER trg_notify_chiron_ride
  AFTER UPDATE OF status ON public.rides
  FOR EACH ROW
  WHEN (public.chiron_legacy_sender_enabled())
  EXECUTE FUNCTION public.notify_chiron_ride();