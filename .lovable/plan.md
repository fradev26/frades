

# Plan: Weekkalender Chauffeur Beschikbaarheid & Automatische Toewijzing

## Samenvatting
Dit plan implementeert een visuele weekkalender voor het beheren van chauffeur werkuren, automatische toewijzing van voertuigen/chauffeurs bij boekingen, en vereenvoudigt de email flow naar alleen bevestigingsmails met directe betaling.

---

## Deel 1: Admin Weekkalender voor Chauffeur Beschikbaarheid

### Wat wordt gebouwd
Een nieuwe admin pagina (`/admin/availability`) met een visuele weekkalender waar admins de werkuren van elke chauffeur kunnen instellen en beheren.

### Visuele layout

```text
┌─────────────────────────────────────────────────────────────┐
│  Chauffeur Beschikbaarheid                                   │
│  [Selecteer Chauffeur ▼]                                     │
├─────────────────────────────────────────────────────────────┤
│         Ma    Di    Wo    Do    Vr    Za    Zo              │
│  06:00  ░░░░  ████  ████  ████  ████  ░░░░  ░░░░            │
│  07:00  ░░░░  ████  ████  ████  ████  ░░░░  ░░░░            │
│  08:00  ████  ████  ████  ████  ████  ████  ░░░░            │
│  ...    ...   ...   ...   ...   ...   ...   ...             │
│  22:00  ████  ████  ████  ████  ████  ░░░░  ░░░░            │
├─────────────────────────────────────────────────────────────┤
│  ████ = Beschikbaar   ░░░░ = Niet beschikbaar               │
│  [Opslaan]                                                   │
└─────────────────────────────────────────────────────────────┘
```

### Functionaliteiten
- Weekweergave met 7 dagen en tijdslots per uur (06:00 - 23:00)
- Klik of drag om beschikbaarheid in/uit te schakelen
- Dropdown om chauffeur te selecteren
- Opslaan knop die de `driver_availability` tabel update
- Bulk-acties: "Hele dag beschikbaar" / "Hele dag niet beschikbaar"

### Nieuwe bestanden

| Bestand | Beschrijving |
|---------|--------------|
| `src/pages/admin/AdminAvailability.tsx` | Hoofdpagina met weekkalender |
| `src/components/admin/AvailabilityGrid.tsx` | Interactief grid component |
| `src/components/admin/DriverSelector.tsx` | Dropdown voor chauffeur selectie |

### Aanpassingen bestaande bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/admin/AdminSidebar.tsx` | Menu item toevoegen voor "Beschikbaarheid" |
| `src/App.tsx` | Route toevoegen voor `/admin/availability` |

---

## Deel 2: Automatische Voertuig/Chauffeur Toewijzing bij Boeking

### Logica
Wanneer een klant een rit boekt, wordt automatisch het beste beschikbare voertuig (met beschikbare chauffeur) geselecteerd:

1. **Bij VehicleStep**: Filter voertuigen op basis van:
   - Voldoende zitplaatsen voor passagiers
   - Status = "available"
   - **NIEUW**: Gekoppelde chauffeur(s) beschikbaar op gekozen datum/tijd

2. **Beschikbaarheidscontrole**:
   - Haal chauffeur beschikbaarheid op voor de gekozen datum/tijd
   - Filter voertuigen die minimaal één beschikbare chauffeur hebben
   - Sorteer op voorkeur (bestaande logica behouden)

### Aanpassingen

| Bestand | Wijziging |
|---------|-----------|
| `src/components/booking/steps/VehicleStep.tsx` | Integreer chauffeur beschikbaarheid check |
| `src/hooks/useDriverAvailability.ts` | Voeg hook toe voor voertuig-gebaseerde beschikbaarheid |

### Nieuwe hook

```text
useAvailableVehiclesWithDrivers(date, time, passengers)
  → Retourneert alleen voertuigen met beschikbare chauffeurs
```

---

## Deel 3: Vereenvoudigde Email Flow

### Huidige situatie
De huidige email flow stuurt meerdere soorten emails:
- booking_confirmation
- driver_assigned
- ride_started
- ride_completed
- rating_request

### Nieuwe situatie
Alleen **bevestigingsmail** na succesvolle betaling:

| Email Type | Status |
|------------|--------|
| `booking_confirmation` | ✅ Behouden - wordt gestuurd NA betaling |
| `driver_assigned` | ❌ Verwijderen |
| `ride_started` | ❌ Verwijderen |
| `ride_completed` | ❌ Verwijderen |
| `rating_request` | ✅ Behouden (apart moment) |

### Aanpassingen

| Bestand | Wijziging |
|---------|-----------|
| `supabase/functions/send-customer-email/index.ts` | Behoud alleen relevante email types |
| Database trigger `notify_customer_ride_status` | Verwijderen of aanpassen |

---

## Deel 4: Directe Betaling bij Boeking

### Huidige flow
1. Klant vult boeking in
2. Rit wordt aangemaakt met status "pending"
3. Bevestigingsmail wordt gestuurd
4. Betaling gebeurt later/apart

### Nieuwe flow
1. Klant vult boeking in
2. Bij "Bevestig & Betaal" → Redirect naar Stripe Checkout
3. Na succesvolle betaling:
   - Rit wordt aangemaakt met status "confirmed"
   - Bevestigingsmail wordt gestuurd
4. Bij annulering Stripe → terug naar booking form

### Technische implementatie

#### Nieuwe Edge Function
`create-ride-checkout/index.ts`:
- Ontvangt alle booking data
- Creëert Stripe Checkout sessie
- Slaat booking data tijdelijk op (in Stripe metadata)
- Retourneert checkout URL

#### Webhook aanpassing
`stripe-webhook/index.ts`:
- Bij succesvolle betaling: creëer rit in database
- Stuur bevestigingsmail

#### Frontend aanpassingen

| Bestand | Wijziging |
|---------|-----------|
| `src/components/booking/BookingWizard.tsx` | Redirect naar Stripe in plaats van directe database insert |
| `src/components/booking/WizardNavigation.tsx` | Knoptekst aanpassen |

---

## Technisch Detail: Beschikbaarheidscheck

```text
Stap-voor-stap bij boeking:

1. Klant selecteert datum/tijd
2. System berekent ophaaltijd (bij route mode: aankomst - reisduur)
3. Query naar driver_availability:
   - day_of_week = dag van ophaaltijd
   - start_time <= ophaaltijd
   - end_time >= ophaaltijd + geschatte ritduur
   - is_available = true
4. Filter voertuigen: alleen tonen als gekoppelde chauffeur beschikbaar is
5. Bij geen beschikbare voertuigen: melding "Geen beschikbare voertuigen op dit tijdstip"
```

---

## Database Wijzigingen

Geen schema wijzigingen nodig - de `driver_availability` tabel bestaat al met alle benodigde velden.

---

## Implementatie Volgorde

### Fase 1: Admin Weekkalender
1. Sidebar menu item toevoegen
2. Route configureren
3. AdminAvailability pagina bouwen
4. AvailabilityGrid component bouwen
5. Opslaan functionaliteit implementeren

### Fase 2: Automatische Toewijzing
1. Hook voor beschikbare voertuigen met chauffeurs
2. VehicleStep aanpassen om beschikbaarheid te controleren
3. Feedback bij geen beschikbaarheid

### Fase 3: Directe Betaling
1. Edge function `create-ride-checkout` maken
2. Stripe webhook aanpassen
3. BookingWizard flow aanpassen
4. Success/cancel pagina's

### Fase 4: Email Vereenvoudiging
1. Database trigger aanpassen
2. Edge function cleanup
3. Testen van nieuwe flow

---

## Samenvatting Nieuwe/Gewijzigde Bestanden

| Actie | Bestand |
|-------|---------|
| Nieuw | `src/pages/admin/AdminAvailability.tsx` |
| Nieuw | `src/components/admin/AvailabilityGrid.tsx` |
| Nieuw | `src/components/admin/DriverSelector.tsx` |
| Nieuw | `supabase/functions/create-ride-checkout/index.ts` |
| Wijzigen | `src/components/admin/AdminSidebar.tsx` |
| Wijzigen | `src/App.tsx` |
| Wijzigen | `src/components/booking/steps/VehicleStep.tsx` |
| Wijzigen | `src/components/booking/BookingWizard.tsx` |
| Wijzigen | `src/hooks/useDriverAvailability.ts` |
| Wijzigen | `supabase/functions/stripe-webhook/index.ts` |
| Wijzigen | `supabase/functions/send-customer-email/index.ts` |

