
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, is_business_account, company_name, company_vat, preferred_language)
  VALUES (
    NEW.id, 
    NEW.email, 
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    COALESCE((NEW.raw_user_meta_data->>'is_business_account')::boolean, false),
    NEW.raw_user_meta_data->>'company_name',
    NEW.raw_user_meta_data->>'company_vat',
    NEW.raw_user_meta_data->>'preferred_language'
  );
  
  -- Auto-assign customer role to new users
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer');
  
  RETURN NEW;
END;
$function$;
