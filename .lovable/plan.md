
# i18n Vertalingen Doorvoeren + Taalvoorkeur bij Registratie

## Overzicht

De vertalingen bestaan al in alle 4 talen (NL, EN, FR, DE) in de JSON-bestanden, maar de pagina's gebruiken nog hardcoded Nederlandse tekst. Dit plan koppelt alle business-pagina's en de sidebar aan het vertaalsysteem, en voegt een optioneel taalkeuzeveld toe bij registratie.

**Admin-pagina's** blijven bewust in het Nederlands -- dit is een interne tool voor het beheerteam.

## Wat er verandert

### 1. Business-pagina's koppelen aan vertalingen
Alle 6 business-pagina's hebben hardcoded Nederlands. De vertaalsleutels bestaan al in `business.json` voor alle talen. Elke pagina krijgt `useTranslation('business')` en alle hardcoded strings worden vervangen door `t()` calls.

**Bestanden:**
- `src/pages/business/BusinessDashboard.tsx` -- alle labels, KPI-titels, quick actions
- `src/pages/business/BusinessBookings.tsx` -- tabs, lege states, annuleer-dialoog, ride type labels
- `src/pages/business/BusinessProfile.tsx` -- formulierlabels, account overzicht
- `src/pages/business/BusinessTeam.tsx` -- teamleden, statussen, knoppen
- `src/pages/business/BusinessSupport.tsx` -- contactopties, FAQ's
- `src/pages/business/BusinessPreferences.tsx` -- tabs, titels, toast-berichten

### 2. Business Sidebar vertalen
`src/components/business/BusinessSidebar.tsx` gebruikt hardcoded Dutch menu-items. Wordt gekoppeld aan `t('business:sidebar.*')`.

### 3. AuthForm hardcoded strings vertalen
Enkele strings in `src/components/auth/AuthForm.tsx` zijn nog hardcoded Nederlands:
- "Telefoonnummer *" (regel 578)
- "Belgisch nummer verplicht voor contactdoeleinden" (regel 594)
- "Wachtwoord vereisten:" (regel 619)
- Password requirement labels (regels 89-93)
- "Welkom bij FRADES! Je wordt nu doorgestuurd." (regel 244)

Nieuwe vertaalsleutels worden toegevoegd aan alle `auth.json` bestanden.

### 4. Taalvoorkeur bij registratie (optioneel veld)
Een dropdown/selector wordt toegevoegd aan het registratieformulier waarmee gebruikers hun voorkeurtaal kunnen kiezen (NL, EN, FR, DE). Standaard wordt de huidige browsertaal geselecteerd.

- De gekozen taal wordt opgeslagen in `profiles.preferred_language`
- Bij inloggen wordt de taal automatisch ingesteld op basis van het profiel
- Nieuwe kolom `preferred_language` (text, nullable) in de `profiles` tabel

### 5. Date-fns locale dynamisch maken
Pagina's zoals BusinessDashboard, BusinessBookings en BusinessTeam gebruiken `{ locale: nl }` hardcoded. Dit wordt dynamisch op basis van `i18n.language`.

## Technische details

### Database-migratie
```sql
ALTER TABLE public.profiles 
ADD COLUMN preferred_language text DEFAULT NULL;
```

### Nieuwe vertaalsleutels (auth namespace)
Toegevoegd aan alle 4 `auth.json` bestanden:

```json
{
  "phoneLabel": "Phone number *",
  "phoneHelp": "Belgian number required for contact purposes",
  "passwordRequirements": "Password requirements:",
  "passwordMinLength": "At least 8 characters",
  "passwordUppercase": "At least one uppercase letter (A-Z)",
  "passwordLowercase": "At least one lowercase letter (a-z)",
  "passwordNumber": "At least one digit (0-9)",
  "passwordSpecial": "At least one special character (!@#$%^&* etc)",
  "welcomeMessage": "Welcome to FRADES! You are being redirected.",
  "preferredLanguage": "Preferred language (optional)",
  "passwordNotMeetRequirements": "Password does not meet all requirements"
}
```

### Taal laden na login
In `useAuth.tsx`, na het ophalen van het profiel, wordt `i18n.changeLanguage(profile.preferred_language)` aangeroepen als het veld ingesteld is.

### Bestanden die gewijzigd worden
1. `src/pages/business/BusinessDashboard.tsx`
2. `src/pages/business/BusinessBookings.tsx`
3. `src/pages/business/BusinessProfile.tsx`
4. `src/pages/business/BusinessTeam.tsx`
5. `src/pages/business/BusinessSupport.tsx`
6. `src/pages/business/BusinessPreferences.tsx`
7. `src/components/business/BusinessSidebar.tsx`
8. `src/components/auth/AuthForm.tsx`
9. `src/hooks/useAuth.tsx`
10. `src/i18n/locales/en/auth.json`
11. `src/i18n/locales/nl/auth.json`
12. `src/i18n/locales/fr/auth.json`
13. `src/i18n/locales/de/auth.json`
14. Database-migratie voor `preferred_language` kolom
