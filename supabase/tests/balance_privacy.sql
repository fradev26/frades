-- Handmatige privacycontrole (uitvoeren als databasebeheerder, verandert niets).
-- Verwacht: get_my_balance geeft enkel de eigen driver_id; kostenlijnen en saldobewegingen zijn onzichtbaar;
-- get_driver_balance voor een andere chauffeur faalt met 42501 'Alleen admins'.
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', json_build_object('sub',(SELECT profile_id::text FROM public.drivers WHERE id='0948103b-bf4a-474c-b0ef-3c3c5e068e23'),'role','authenticated')::text, true);
SELECT (public.get_my_balance())->>'driver_id' AS sees,
  (SELECT count(*) FROM public.monthly_costs) AS costs_visible,
  (SELECT count(*) FROM public.driver_balance_entries) AS entries_visible;
SELECT public.get_driver_balance('a0c16ea6-969f-40a3-83e5-5247e4d5e375'); -- moet falen
ROLLBACK;
