

## Plan: Fix zakelijke account routing naar /business

### Oorzaak

De `handle_new_user()` trigger (migratie 20260224) is gewijzigd om `is_business_account`, `company_name` en `company_vat` **niet meer** te kopiëren vanuit de signup metadata naar het `profiles` record. Hierdoor:

1. **Signup**: Gebruiker registreert zich met `is_business_account: true` in metadata → trigger maakt profiel aan met `is_business_account = false` (default)
2. **Auth redirect**: `useAuth` leest `profiles.is_business_account` → altijd `false` → redirect naar `/` i.p.v. `/business`
3. **ProtectedRoute**: `/business` vereist `isBusinessAccount` → `false` → gebruiker wordt weggestuurd

### Oplossing

**1. Database migratie: herstel business-velden in `handle_new_user()`**

De trigger moet `is_business_account`, `company_name` en `company_vat` weer uit `raw_user_meta_data` overnemen bij INSERT. De bestaande `validate_business_status_trigger` (op UPDATE) blijft intact.

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (
    id, email, full_name, phone, preferred_language,
    is_business_account, company_name, company_vat
  ) VALUES (
    NEW.id, NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    NEW.raw_user_meta_data->>'preferred_language',
    COALESCE((NEW.raw_user_meta_data->>'is_business_account')::boolean, false),
    NEW.raw_user_meta_data->>'company_name',
    NEW.raw_user_meta_data->>'company_vat'
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer');
  RETURN NEW;
END;
$$;
```

**2. Fix bestaand test-account** (handmatig of via migratie)

Het account `test@buz.be` dat zojuist is aangemaakt heeft nu `is_business_account = false`. Een data-fix SQL zal de metadata-waarden synchroniseren naar het profiel voor accounts die al verkeerd zijn aangemaakt.

```sql
UPDATE public.profiles p
SET is_business_account = true,
    company_name = u.raw_user_meta_data->>'company_name',
    company_vat = u.raw_user_meta_data->>'company_vat'
FROM auth.users u
WHERE p.id = u.id
  AND (u.raw_user_meta_data->>'is_business_account')::boolean = true
  AND p.is_business_account = false;
```

### Bestanden

| Bestand | Actie |
|---------|-------|
| Database migratie | Herstel `handle_new_user()` + fix bestaande data |

Geen frontend-wijzigingen nodig — de auth-logica en routing werken al correct, alleen de data in `profiles` werd niet goed gevuld.

