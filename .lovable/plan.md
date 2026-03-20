

## Plan: Gebruikerskortingen in de prijsadmin

### Wat wordt gebouwd
Een systeem waarmee admins (tijdelijke) kortingen kunnen toekennen aan specifieke klanten. Bijvoorbeeld: "Klant X krijgt 15% korting tot 31 maart" of "Klant Y krijgt €10 korting per rit".

### Database

**Nieuwe tabel `customer_discounts`:**
- `id` (uuid, PK)
- `customer_id` (uuid, NOT NULL) — verwijst naar profiles.id
- `discount_type` ('percentage' | 'fixed_amount')
- `discount_value` (numeric) — percentage (0-100) of vast bedrag in €
- `reason` (text) — interne notitie voor admin
- `valid_from` (timestamptz, default now())
- `valid_until` (timestamptz, nullable) — NULL = permanent
- `max_uses` (integer, nullable) — NULL = onbeperkt
- `times_used` (integer, default 0)
- `is_active` (boolean, default true)
- `created_by` (uuid) — admin die het aanmaakte
- `created_at`, `updated_at`

**RLS policies:**
- Admins: ALL
- Klanten: SELECT eigen kortingen (zodat ze hun korting in de booking flow kunnen zien)

### Edge Function aanpassing: `calculate-price`
Na de huidige prijsberekening en voor de BTW-berekening:
1. Als `customerId` aanwezig is, query `customer_discounts` voor actieve, geldige kortingen
2. Pas de korting toe op `totalPrice` (voor BTW)
3. Voeg `discountApplied`, `discountAmount`, `discountReason` toe aan de response
4. Increment `times_used`

### Frontend: nieuw tab "Kortingen" in AdminPricing

**Nieuw component `PricingDiscounts.tsx`:**
- Tabel met alle kortingen (klant, type, waarde, geldig tot, gebruik, status)
- "Nieuwe korting" dialog:
  - Klant zoeken (autocomplete op profielen)
  - Type: percentage of vast bedrag
  - Waarde
  - Geldig tot (optioneel datumveld)
  - Max gebruik (optioneel)
  - Reden (intern)
- Inline deactiveren/verwijderen van kortingen

**Nieuw tab in `AdminPricing.tsx`:**
- Toevoegen van een "Kortingen" tab met `Tag` icoon naast de bestaande 7 tabs

**Nieuw hook `useCustomerDiscounts.ts`:**
- CRUD operaties op `customer_discounts`
- Query met filters (actief, klant, verlopen)

### Zichtbaarheid voor klant
In de booking flow (`PaymentStep` / prijsoverzicht): als een korting actief is, toon een regel "Korting: -€X" of "Korting: -X%" in de prijsuitsplitsing.

### Bestanden

1. **Migration** — `customer_discounts` tabel + RLS
2. **`supabase/functions/calculate-price/index.ts`** — korting toepassen voor BTW
3. **`src/hooks/useCustomerDiscounts.ts`** — nieuw CRUD hook
4. **`src/components/admin/pricing/PricingDiscounts.tsx`** — nieuw admin UI component
5. **`src/pages/admin/AdminPricing.tsx`** — nieuw tab toevoegen

