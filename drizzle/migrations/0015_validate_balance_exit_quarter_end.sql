CREATE OR REPLACE FUNCTION public.is_quarter_end(p_date date)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT p_date IS NULL OR to_char(p_date, 'MM-DD') IN ('03-31', '06-30', '09-30', '12-31'); $$;
GRANT EXECUTE ON FUNCTION public.is_quarter_end(date) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_balance_exit_date()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF NOT public.is_quarter_end(NEW.exit_date) THEN
    RAISE EXCEPTION 'Uitstapdatum moet de laatste dag van een kwartaal zijn' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_balance_exit_date
BEFORE INSERT OR UPDATE ON public.driver_balance_settings
FOR EACH ROW EXECUTE FUNCTION public.validate_balance_exit_date();