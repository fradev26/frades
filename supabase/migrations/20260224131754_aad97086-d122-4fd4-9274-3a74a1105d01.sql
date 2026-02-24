
-- 1. Fix handle_new_user: remove business fields from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, preferred_language)
  VALUES (
    NEW.id, 
    NEW.email, 
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    NEW.raw_user_meta_data->>'preferred_language'
  );
  
  -- Auto-assign customer role to new users
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer');
  
  RETURN NEW;
END;
$$;

-- 2. Create validation trigger to enforce VAT requirement for business accounts
CREATE OR REPLACE FUNCTION public.validate_business_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- If setting is_business_account to true, require valid company_vat
  IF NEW.is_business_account = true THEN
    -- company_vat must exist and match pattern: 2 letters + at least 8 chars total
    IF NEW.company_vat IS NULL 
       OR length(trim(NEW.company_vat)) < 8 
       OR NOT (trim(NEW.company_vat) ~ '^[A-Za-z]{2}') THEN
      RAISE EXCEPTION 'Een geldig BTW-nummer is vereist om een zakelijk account te activeren (minimaal 8 tekens, begint met 2 letters)';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- 3. Create trigger on profiles BEFORE UPDATE
CREATE TRIGGER validate_business_status_trigger
BEFORE UPDATE ON public.profiles
FOR EACH ROW
WHEN (NEW.is_business_account IS DISTINCT FROM OLD.is_business_account OR NEW.company_vat IS DISTINCT FROM OLD.company_vat)
EXECUTE FUNCTION public.validate_business_status();
