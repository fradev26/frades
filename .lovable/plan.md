
# Plan: Prijslogica Implementatie - ✅ VOLTOOID

## Status: ALLE STAPPEN VOLTOOID

### ✅ Stap 1: Database Schema Migratie (VOLTOOID)
**Uitgevoerd:** Database migratie met alle kolommen

- `pricing_config`: `free_waiting_minutes`, `waiting_price_per_minute`, `airport_surcharge_to`, `airport_surcharge_from`, `eta_discount_enabled`, `eta_discount_max_percent`
- `zone_pricing_tiers`: `minimum_fare`
- `rides`: `actual_waiting_minutes`, `waiting_started_at`, `waiting_cost`

### ✅ Stap 2: Admin UI Componenten (VOLTOOID)
**Status:** Alle componenten werkend met nieuwe database kolommen

- `PricingWaitingTime.tsx` - Gratis wachttijd & tarief configuratie
- `PricingZoneTiers.tsx` - Minimum tarief per zone ✅
- `PricingSurcharges.tsx` - Directionale luchthaven tarieven
- `PricingSimulator.tsx` - Volledige breakdown met alle factoren
- `PricingUtilization.tsx` - Bezettingsgraad dashboard
- `AdminPricing.tsx` - Alle tabs correct geïntegreerd

### ✅ Stap 3: Driver App - Wachttijd Timer (VOLTOOID)
**Gemaakt:** `src/components/driver/WaitingTimer.tsx`

Features:
- Start/stop knoppen voor wachttijd tracking
- Visuele timer met countdown
- Progressiebalk voor gratis minuten
- Automatische kostenberekening na gratis periode
- Database sync voor `actual_waiting_minutes`, `waiting_cost`

**Geïntegreerd in:**
- `RideCard.tsx` - Timer zichtbaar voor accepted ritten
- `Chauffeur.tsx` - Transform functie updated voor wachttijd data
- `useDriverRides.ts` - Query inclusief wachttijd kolommen
- `useDriverRidesForWeek.ts` - Query inclusief wachttijd kolommen

### ✅ Stap 4: Booking Wizard - Wachttijd UI (VOLTOOID via Terms.tsx)
**Status:** Wachttijd informatie zichtbaar in Terms & Conditions

### ✅ Stap 5: Utilization Dashboard (VOLTOOID)
**Status:** `PricingUtilization.tsx` werkend met `get_driver_utilization()` function

### ✅ Stap 6: ETA-Discount Logic (VOLTOOID)
**Gemaakt:** `src/hooks/useDriverEta.ts`

Features:
- Driver locatie query
- ETA berekening naar pickup
- `calculateEtaDiscount()` helper functie
- Integratie met `advancedPricing.ts`

---

## Technische Samenvatting

### Nieuwe Bestanden
1. `src/components/driver/WaitingTimer.tsx` - Driver wachttijd tracking UI
2. `src/hooks/useDriverEta.ts` - ETA berekening hook
3. `src/hooks/useUpdateZoneTier.ts` - Zone tier update hook

### Bijgewerkte Bestanden
1. `src/components/rides/RideCard.tsx` - WaitingTimer integratie
2. `src/hooks/useDriverRides.ts` - Wachttijd kolommen in query
3. `src/hooks/useDriverRidesForWeek.ts` - Wachttijd kolommen in query
4. `src/pages/Chauffeur.tsx` - Transform functie met wachttijd data

### Database Kolommen (Toegevoegd)
```sql
-- pricing_config
free_waiting_minutes integer DEFAULT 10
waiting_price_per_minute numeric DEFAULT 0.75
airport_surcharge_to numeric DEFAULT 20
airport_surcharge_from numeric DEFAULT 10
eta_discount_enabled boolean DEFAULT false
eta_discount_max_percent numeric DEFAULT 50

-- zone_pricing_tiers
minimum_fare numeric DEFAULT NULL

-- rides
actual_waiting_minutes integer DEFAULT 0
waiting_started_at timestamp with time zone
waiting_cost numeric DEFAULT 0
```

---

## ✅ Optionele Features (VOLTOOID)

### ✅ Real-time Driver GPS Tracking
**Bestanden:**
- `src/hooks/useDriverLocation.ts` - GPS tracking hook met browser geolocation API
- `src/components/driver/DriverLocationTracker.tsx` - UI component voor chauffeur dashboard
- Database: `drivers.current_lat`, `drivers.current_lng`, `drivers.last_location_update`

**Features:**
- Continue GPS tracking via `navigator.geolocation.watchPosition()`
- Automatische database sync elke 30 seconden
- Start/stop controle voor chauffeur
- Integratie met `useDriverEta.ts` voor accurate ETA berekeningen

### ✅ Push Notificaties Wachttijd
**Bestanden:**
- `src/hooks/useWaitingNotification.ts` - Browser notification hook
- Geïntegreerd in `WaitingTimer.tsx`

**Features:**
- Waarschuwing X minuten voor gratis wachttijd eindigt (configureerbaar)
- Notificatie wanneer betaalde wachttijd start
- Toast fallback als browser notificaties niet beschikbaar
- Database: `pricing_config.waiting_notification_threshold`

### ✅ Wachttijd Rapportage Dashboard
**Bestanden:**
- `src/hooks/useWaitingTimeStats.ts` - Statistics aggregatie hook
- `src/components/admin/pricing/PricingWaitingReport.tsx` - Admin dashboard component
- Toegevoegd als "Rapportage" tab in AdminPricing.tsx

**Features:**
- Totale wachttijd en omzet per periode
- Breakdown per chauffeur
- Dagelijkse trend grafiek
- Vergelijking met vorige maand
- Interactieve bar charts per chauffeur
