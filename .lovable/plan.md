

# Business Riders: Uitnodigingssysteem

## Wat wordt er gebouwd?
Businessmanagers kunnen medewerkers ("riders") uitnodigen voor hun zakelijke account. Riders krijgen een eigen login waarmee ze:
- Eigen ritten kunnen boeken (op factuur van het bedrijf)
- Eigen ritten kunnen bekijken en beheren
- 24/7 support kunnen bereiken

Riders zien NIET:
- Facturatie en facturen
- Bedrijfsprofiel en -gegevens
- Ritten van andere medewerkers
- Het team-/ridersbeheer

## Overzicht van de flow

```text
Manager logt in
  +-- Dashboard (volledig, inclusief KPI's van alle ritten)
  +-- Facturatie
  +-- Bedrijfsprofiel
  +-- Teambeheer (nieuw) --> Riders uitnodigen / verwijderen
  +-- Boekingen (alle ritten van het bedrijf)

Rider logt in (via uitnodiging)
  +-- Dashboard (alleen eigen ritten)
  +-- Mijn Boekingen (alleen eigen ritten)
  +-- Nieuwe Rit boeken
  +-- Support
```

---

## Technische Details

### 1. Database: nieuwe tabel `business_riders`
Koppelt medewerkers aan een zakelijk account:

| Kolom | Type | Beschrijving |
|-------|------|-------------|
| id | uuid (PK) | |
| business_owner_id | uuid (FK profiles) | De manager/eigenaar |
| rider_user_id | uuid (FK profiles) | De uitgenodigde medewerker |
| invited_at | timestamptz | Tijdstip van uitnodiging |
| status | text | 'active' / 'revoked' |

RLS-beleid:
- Managers zien alleen riders van hun eigen bedrijf
- Riders zien alleen hun eigen koppeling
- Admins zien alles

### 2. Edge Function: `invite-business-rider`
- Ontvangt: e-mail, naam, telefoon (optioneel)
- Maakt een nieuw gebruikersaccount aan (of koppelt een bestaand account)
- Voegt een rij toe aan `business_riders`
- Stuurt een uitnodigingsmail via Resend

### 3. Auth-context uitbreiden
- Nieuwe velden in `useAuth`: `isBusinessRider` en `businessOwnerId`
- Bij login wordt gecheckt of de gebruiker in `business_riders` voorkomt
- `ProtectedRoute` krijgt een nieuw role-type: `"business_rider"`

### 4. UI-aanpassingen

**Sidebar (BusinessSidebar.tsx)**:
- Voor managers: huidig menu + nieuw item "Teamleden"
- Voor riders: alleen "Nieuwe Rit", "Mijn Boekingen", "Support"

**Nieuwe pagina: `/business/team` (alleen voor managers)**:
- Lijst van uitgenodigde riders (naam, e-mail, status)
- Knop "Medewerker uitnodigen" met dialoog (naam, e-mail, telefoon)
- Knop om rider te deactiveren

**Dashboard aanpassing**:
- Managers: blijft ongewijzigd (alle ritten van het bedrijf)
- Riders: toont alleen eigen ritten en KPI's

**Boekingen aanpassing (`useBusinessRides.ts`)**:
- Riders: filtert op `customer_id = eigen user id`
- Manager: toont alle ritten van het bedrijf (eigen + alle riders)

**Rit aanmaken**:
- Riders boeken op naam van het bedrijfsaccount (payment_method = 'invoice')
- De `customer_id` wordt de rider's eigen user ID, maar er wordt een `business_account_id` kolom toegevoegd aan rides zodat de manager alle bedrijfsritten kan zien

### 5. Rides tabel uitbreiden
Nieuwe kolom `business_account_id` (uuid, nullable) op de `rides` tabel:
- Bij boeking door een rider wordt dit gevuld met de `business_owner_id`
- Bij boeking door de manager zelf wordt dit gevuld met hun eigen ID
- Hierdoor kan de manager alle bedrijfsritten opvragen

### 6. Bestanden die worden aangemaakt of gewijzigd

**Nieuw:**
- `supabase/functions/invite-business-rider/index.ts` - Edge function voor uitnodigingen
- `src/pages/business/BusinessTeam.tsx` - Teambeheerpagina
- `src/components/business/InviteRiderDialog.tsx` - Uitnodigingsdialoog
- `src/hooks/useBusinessRiders.ts` - Hook voor riders CRUD
- Database migratie voor `business_riders` tabel + `business_account_id` kolom op rides

**Gewijzigd:**
- `src/hooks/useAuth.tsx` - Rider-detectie toevoegen
- `src/hooks/useBusinessRides.ts` - Filteren op basis van rol (manager vs rider)
- `src/hooks/useBusinessInvoices.ts` - Manager: alle bedrijfsritten; Rider: niet beschikbaar
- `src/components/business/BusinessSidebar.tsx` - Menu-items conditioneel tonen
- `src/components/business/BusinessLayout.tsx` - Rider-context ondersteuning
- `src/components/auth/ProtectedRoute.tsx` - Business rider role toevoegen
- `src/pages/business/BusinessDashboard.tsx` - KPI's filteren op rol
- `src/App.tsx` - Route voor `/business/team` toevoegen
- `src/pages/business/BusinessBooking.tsx` - `business_account_id` meesturen bij boeking

