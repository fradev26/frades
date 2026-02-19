
# Fase 1: Business Dashboard - Kern ✅

## Status: VOLTOOID

Alle kernfuncties zijn geïmplementeerd:
- Database tabellen (business_bookings_config, corporate_premium_status)
- BusinessLayout + donker premium thema
- 6 routes (/business/...)
- BusinessBooking met 4 rittypes
- create-business-ride edge function
- BusinessBookings + herboekingsfunctie
- BusinessInvoices overzicht
- BusinessProfile + Corporate Premium status
- Auth redirect logica

# Fase 2: Uitbreidingen ✅

## Status: VOLTOOID

### 1. Corporate Premium Auto-toekenning ✅
- DB trigger `update_corporate_premium_on_ride_complete` 
- Telt maandelijkse zakelijke ritten automatisch
- Bij ≥8 ritten: `is_premium = true` met voordelen (-5% luchthaven, geen nachttoeslag)
- Upsert in `corporate_premium_status` tabel

### 2. Wachttijd Automatisering ✅
- WaitingTimer component uitgebreid met `overrideFreeMinutes` prop
- Luchthaven-ritten krijgen automatisch 30 min gratis wachttijd (i.p.v. 10 min)
- RideCard en DriverRide interface uitgebreid met `ride_type`
- Automatische kostenberekening na gratis minuten

### 3. Admin Financieel Dashboard per Rittype ✅
- `BusinessRevenueBreakdown` component op AdminRevenue pagina
- Omzet per rittype (Stadsrit, Luchthaven, Executive Halve/Volledige Dag)
- Corporate vs non-corporate ratio
- Unieke zakelijke klanten count
- Totale Premium kortingen overzicht

### 4. Maandfacturatie PDF Generatie ✅
- `generate-monthly-invoices` edge function
- Groepeert ritten per klant
- Creëert invoice + invoice_items records
- Uniek factuurnummer: FRADES-YYYYMM-NNN
- Cron job: draait elke laatste dag van de maand om 09:00
- 30 dagen betalingstermijn

# Fase 3: Geavanceerde Features ✅

## Status: VOLTOOID

### 1. Surge Pricing Blokkering Zakelijk ✅
- `calculate-price` edge function controleert `is_business_account` en `corporate_premium_status`
- Zakelijke klanten worden uitgesloten van nacht-, weekend- en surge-toeslagen
- Response bevat `isBusinessAccount`, `isPremiumCorporate` en `surchargesBlocked` velden

### 2. PDF Factuur Generatie ✅
- `generate-monthly-invoices` genereert HTML-facturen met bedrijfslogo
- Factuur bevat: klantgegevens, BTW-nummer, ritdetails, Corporate Premium kortingen
- 6% BTW (personenvervoer België)
- Opslag in `invoices` storage bucket (privé, RLS-beschermd)
- Signed URL (365 dagen geldig) opgeslagen in `pdf_url` kolom

### 3. Push Notificaties Zakelijke Boekingen ✅
- `notifications` tabel met RLS policies
- Realtime subscriptions via Supabase Realtime
- DB trigger `notify_business_booking` op INSERT en UPDATE van rides
- Notificaties bij: boeking bevestigd, chauffeur toegewezen, rit gestart, rit voltooid
- `NotificationBell` component met unread count badge
- Browser Notification API integratie
- Geïntegreerd in BusinessLayout

### 4. Bezettingsoptimalisatie ✅
- `optimize-assignment` edge function
- Scoring systeem op basis van:
  - Beschikbaarheid (rooster check)
  - Proximity (GPS-afstand tot ophaallocatie)
  - Voertuig geschiktheid (zitplaatsen, status)
  - Conflictdetectie (overlappende ritten + 15 min buffer)
  - Werklastverdeling (minder ritten = hogere score)
  - Chauffeur rating bonus
- Top 5 suggesties + automatische toewijzing optie
- Gedeployed als edge function

## Buiten Scope (toekomstige fases)
- Visuele PDF generatie (momenteel HTML, geschikt voor print)
- Multi-taal facturen
- SMS notificaties
- Geavanceerde bezettingsalgoritmes (machine learning)
- Push notificaties via FCM/APNs voor native apps

# Fase 5: Routing Optimalisatie ✅

## Status: VOLTOOID

### 1. Tussenrit Reistijd Berekening ✅
- Reistijdindicator altijd zichtbaar tussen opeenvolgende ritten (niet alleen bij conflict)
- Groene "+Xmin marge" badge wanneer er voldoende tijd tussen ritten is
- Verbeterde laadtekst: "Reistijden berekenen..."
- Gebaseerd op bestaande `calculate-travel-time` edge function met ORS + spitsuurberekening

### 2. Dagplanning Kaartweergave ✅
- `DayPlanningMap` component met Apple MapKit JS integratie
- Lijst/Kaart toggle op de AdminCalendar pagina
- Ritten gegroepeerd per voertuig met unieke kleuren
- Pickup markers (genummerd) en dropoff markers (✓)
- Doorgetrokken lijnen voor ritroutes, stippellijnen voor tussenrit reistijd
- Legenda met voertuig-kentekens en aantal ritten
- Auto-zoom naar alle markers

# Fase 4: Self-Service & Automatisering ✅

## Status: VOLTOOID

### 1. Admin Factuurbeheer ✅
- Nieuwe `/admin/invoices` pagina met volledig factuuroverzicht
- KPI-kaarten: totaal, openstaand, betaald, vervallen
- Zoeken op klant/factuurnummer + statusfilter
- Statuswijziging: markeer als betaald of vervallen
- Handmatig facturen genereren vanuit admin panel
- PDF/HTML download link per factuur

### 2. Chauffeur Prestatie Dashboard ✅
- Nieuwe `/admin/driver-performance` pagina
- KPI-samenvatting: gem. omzet, gem. rating, totaal ritten, top performer
- Gedetailleerde tabel met: status, rating, ritten, FRADES/extern omzet, €/uur
- Periode-filter (deze maand, vorige maand, alles)
- Sorteer op omzet, ritten of rating
- Visuele prestatie-balk per chauffeur

### 3. Klant Self-Service Factuurportaal ✅
- BusinessInvoices pagina uitgebreid met download-knop per factuur
- Status-badges (Betaald/Vervallen/In afwachting) met kleurcodering
- Periode-informatie per factuur

### 4. Geautomatiseerde Herinneringen ✅
- `send-overdue-reminders` edge function
- Automatisch markeren van vervallen facturen (due_date < vandaag)
- E-mail herinnering bij vervallen facturen via Resend
- Wekelijks overzicht voor zakelijke klanten (elke maandag)
- Cron job: dagelijks om 08:00
- Deduplicatie via email_logs tabel
