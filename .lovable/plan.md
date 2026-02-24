

## Publish-Readiness Fixes

### Overzicht van alle wijzigingen

Dit plan bevat alle security- en robuustheidsverbeteringen die nodig zijn voor publicatie, met de aangepaste regel dat klanten zelf hun `is_business_account` status mogen activeren **mits** ze een geldig BTW-nummer invullen.

---

### 1. Business Account Self-Grant: Aangepaste beveiliging

**Huidige situatie:** Gebruikers kunnen `is_business_account: true` meesturen bij registratie via signup metadata, zonder BTW-nummer.

**Oplossing:**
- De `handle_new_user` trigger aanpassen zodat `is_business_account` NIET meer uit signup metadata wordt gelezen (voorkomt privilege escalation bij registratie)
- De RLS update-policy op profiles aanpassen: gebruikers mogen `is_business_account` alleen op `true` zetten wanneer `company_vat` een geldig formaat heeft (minimaal 8 karakters, begint met 2 letters)
- De frontend `handleUpdateBusiness` in Account.tsx aanpassen met client-side BTW-validatie en een duidelijke foutmelding

**Database migratie:**
```text
1. ALTER handle_new_user(): verwijder is_business_account, company_name, company_vat uit de INSERT
2. CREATE FUNCTION validate_business_status(): trigger die voorkomt dat is_business_account=true wordt gezet zonder geldige company_vat
3. CREATE TRIGGER on profiles BEFORE UPDATE: roept validate_business_status() aan
```

**Frontend wijziging (Account.tsx):**
- BTW-nummer validatie toevoegen (regex: begint met 2 letters + minimaal 8 cijfers)
- `is_business_account` alleen op `true` zetten als `company_vat` geldig is
- Bij leeg BTW-nummer: `is_business_account` wordt `false`

---

### 2. Rate Limiting op Ride Creation (KRITIEK)

**Probleem:** `create-direct-ride` en `create-demo-ride` staan onbeperkte gastboekingen toe.

**Oplossing:** IP-based rate limiting toevoegen aan beide edge functions (max 5 boekingen per uur per IP). Implementatie via een in-memory Map met IP-adressen en timestamps.

**Bestanden:**
- `supabase/functions/create-direct-ride/index.ts`
- `supabase/functions/create-demo-ride/index.ts`

---

### 3. XSS Sanitization in TrackingMap (BELANGRIJK)

**Probleem:** `tracking.driverName` wordt ongesanitized als `title` meegegeven aan MapKit annotations.

**Oplossing:** Een `sanitizeText` helper toevoegen die HTML-entities en speciale karakters escaped. Toepassen op alle dynamische strings in de map annotations.

**Bestand:** `src/components/tracking/TrackingMap.tsx`

---

### 4. Robots.txt Update (MEDIUM)

**Probleem:** Beschermde `/business/` routes staan niet in de disallow-lijst.

**Oplossing:** `Disallow: /business/` toevoegen, met een expliciete `Allow: /business/landing` zodat de landingspagina indexeerbaar blijft.

**Bestand:** `public/robots.txt`

---

### Technische details

| Bestand | Wijziging |
|---|---|
| Database migratie | `handle_new_user()` aanpassen + validatie-trigger op profiles |
| `src/pages/portal/Account.tsx` | BTW-validatie + conditionele `is_business_account` |
| `supabase/functions/create-direct-ride/index.ts` | Rate limiting (IP-based, max 5/uur) |
| `supabase/functions/create-demo-ride/index.ts` | Rate limiting (IP-based, max 5/uur) |
| `src/components/tracking/TrackingMap.tsx` | sanitizeText helper |
| `public/robots.txt` | Business routes disallow + landing allow |

