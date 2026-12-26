-- Voor welke activiteit een kost is. Leeg = algemeen. De verdeling over chauffeurs en de saldo's gebruiken deze kolom niet.
ALTER TABLE public.monthly_costs ADD COLUMN activity text;
ALTER TABLE public.monthly_costs ADD CONSTRAINT monthly_costs_activity_check CHECK (activity IN ('Taxi', 'Detailing', 'Collection Care', 'Privé vervoer', 'Tracker'));

-- De CSV-import bewaart de activiteit als het bestand er een bevat.
CREATE OR REPLACE FUNCTION public.replace_monthly_costs(p_rows jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n integer;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Alleen admins' USING ERRCODE='42501'; END IF;
 DELETE FROM monthly_costs WHERE month IN (SELECT DISTINCT (r->>'month')::date FROM jsonb_array_elements(p_rows) r);
 INSERT INTO monthly_costs(month,category,description,amount,driver_id,allocation,activity,created_by)
 SELECT (r->>'month')::date,r->>'category',nullif(r->>'description',''),(r->>'amount')::numeric,nullif(r->>'driver_id','')::uuid,
 coalesce(nullif(r->>'allocation',''),CASE WHEN r->>'category' IN ('Brandstof/laden','Onderhoud') AND (r->>'month')::date >= date '2026-11-01' THEN 'km' ELSE 'gelijk' END),nullif(r->>'activity',''),auth.uid() FROM jsonb_array_elements(p_rows) r;
 GET DIAGNOSTICS n=ROW_COUNT; RETURN n;
END $function$;
