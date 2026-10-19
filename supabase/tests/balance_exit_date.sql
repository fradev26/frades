-- Alleen controles; geen gegevens worden gewijzigd.
SELECT public.is_quarter_end('2026-12-31'::date) AS december_valid,
  NOT public.is_quarter_end('2027-01-31'::date) AS january_invalid,
  public.is_quarter_end(NULL::date) AS no_exit_valid,
  public.is_quarter_end('2026-03-31'::date)
    AND public.is_quarter_end('2026-06-30'::date)
    AND public.is_quarter_end('2026-09-30'::date) AS other_quarters_valid;