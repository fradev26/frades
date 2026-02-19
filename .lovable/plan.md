
# Fase 1: Business Dashboard - Kern

## Overzicht
Een apart zakelijk portaal op `/business/...` met eigen donker premium thema, eigen sidebar-navigatie, en een vereenvoudigde boekingsflow zonder online betaling. Zakelijke klanten (is_business_account = true) worden na login automatisch doorgestuurd.

## Database Wijzigingen

### 1. Nieuwe tabel: `business_bookings_config`
Slaat flat-rate configuratie op voor luchthavens en dagblokken:

```text
business_bookings_config
  id              uuid PK
  type            text (airport_flat_rate | executive_block)
  name            text (bv. "Brussels Airport", "Halve Dag")
  price           numeric
  description     text
  included_waiting_minutes  integer (30 voor luchthaven)
  max_hours       integer (null voor luchthaven, 4/8 voor dagblok)
  extra_hour_rate numeric (null voor luchthaven, 85 voor dagblok)
  is_active       boolean
  created_at      timestamptz
  updated_at      timestamptz
```
RLS: Admins full CRUD, authenticated users SELECT op actieve items.

### 2. Nieuwe tabel: `corporate_premium_status`
Houdt Corporate Premium status bij per bedrijfsaccount:

```text
corporate_premium_status
  id              uuid PK
  user_id         uuid (verwijst naar profiles.id)
  is_premium      boolean default false
  monthly_ride_count integer default 0
  premium_since   timestamptz
  updated_at      timestamptz
```
RLS: Users eigen record, admins alles.

### 3. Kolom toevoegen aan `rides`
- `ride_type` text (default 'standard') -- waarden: 'standard', 'airport', 'executive_half', 'executive_full'
- `corporate_discount_applied` numeric default 0

### 4. Kolom toevoegen aan `profiles`
- `billing_address` text (factuuradres)

## Nieuwe Pagina's & Componenten

### Routing (6 routes)
```text
/business                --> BusinessDashboard (overzicht)
/business/book           --> BusinessBooking (nieuwe rit)
/business/bookings       --> BusinessBookings (mijn boekingen)
/business/invoices       --> BusinessInvoices (facturatie)
/business/profile        --> BusinessProfile (bedrijfsprofiel)
/business/support        --> BusinessSupport (24/7 contact)
```

### Layout: `BusinessLayout.tsx`
- Donker premium thema (eigen CSS variabelen via data-attribute)
- Eigen sidebar met 6 menu-items
- Minimalistisch, grote typografie
- Logo + bedrijfsnaam in header
- Corporate Premium badge indien van toepassing

### Boekingsflow: `BusinessBooking.tsx`
Eenpagina flow met 5 velden:

**Stap 1 - Rit Type** (4 grote visuele knoppen):
- Stadsrit (auto-icoon)
- Luchthaven (vliegtuig-icoon)
- Executive Halve Dag (aktetas-icoon)
- Executive Volledige Dag (aktetas-icoon)

**Stadsrit**: Ophaal, bestemming, datum, tijd, passagiers. Toont "Premium Transfer - bedrag" (minimaal 95 euro). Geen km-prijs zichtbaar.

**Luchthaven**: Selectie luchthaven, flat rate tonen, vluchtnummer veld. Toont "Premium Airport Service - bedrag, inclusief vluchttracking en parkeerkosten".

**Executive Dagblokken**: Starttijd, ophaallocatie, regio. Vaste prijzen (360/690 euro). Extra uren a 85 euro/u.

**Bevestiging**: Geen betaalknop. Status = "Gefactureerd eind maand". Eenvoudige bevestigingsmelding.

### Mijn Boekingen: `BusinessBookings.tsx`
- 3 tabs: Aankomend, In uitvoering, Afgerond
- Annuleerknop met duidelijke voorwaarden (minder dan 12u = 50%, minder dan 4u = 100%)
- "Boek opnieuw" knop (1 klik herhaalboeking)

### Facturatie: `BusinessInvoices.tsx`
- Lopende maand totaal
- Aantal ritten per type
- Toegepaste voordelen (Corporate Premium)
- PDF download
- Geen betaalknoppen

### Bedrijfsprofiel: `BusinessProfile.tsx`
- Bedrijfsgegevens bewerken
- Corporate Premium status indicator
- Factuuradres

## Edge Function: `create-business-ride`
Nieuwe edge function specifiek voor zakelijke boekingen:
- Geen Stripe integratie
- Payment method altijd "invoice"
- Payment status altijd "invoiced"
- Minimumtarief-check (geen rit onder 80 euro)
- Annulatiekosten berekening
- Flat rate lookup voor luchthavens
- Dagblok prijsberekening

## Auth Flow Aanpassing
- Na login: als `is_business_account === true`, redirect naar `/business`
- `ProtectedRoute` uitbreiden met `requiredRole="business"` check (of via is_business_account flag)

## Premium Thema
Donkere CSS variabelen op `[data-theme="business"]`:
- Background: diepblauw/zwart
- Foreground: wit/lichtgrijs
- Accent: goud of premium blauw
- Grote knoppen, minimale tabellen

## Buiten Scope (latere fases)
- Corporate Premium automatische toekenning (8+ ritten/maand)
- Wachttijd automatisering (chauffeur-app timer)
- Admin financieel dashboard per type
- Automatische maandfacturatie PDF generatie
- Bezettingsoptimalisatie logica
- Surge/dynamic pricing blokkering

## Technische Details

### Volgorde van implementatie
1. Database migratie (nieuwe tabellen + kolommen)
2. BusinessLayout + donker thema
3. Routing in App.tsx
4. BusinessBooking pagina met rittypes
5. create-business-ride edge function
6. BusinessBookings + herboekingsfunctie
7. BusinessInvoices overzicht
8. BusinessProfile + Corporate Premium status
9. Auth redirect logica

### Bestandsstructuur
```text
src/pages/business/
  BusinessDashboard.tsx
  BusinessBooking.tsx
  BusinessBookings.tsx
  BusinessInvoices.tsx
  BusinessProfile.tsx
  BusinessSupport.tsx

src/components/business/
  BusinessLayout.tsx
  BusinessSidebar.tsx
  RideTypeSelector.tsx
  AirportSelector.tsx
  ExecutiveBlockCard.tsx
  BusinessRideCard.tsx
  RebookButton.tsx

src/hooks/
  useBusinessRides.ts
  useCorporatePremium.ts
  useBusinessInvoices.ts

supabase/functions/
  create-business-ride/index.ts
```
