
# Plan: Geavanceerde Pricing Logica Uitbreidingen

## Overzicht

Dit plan voegt 5 strategische functionaliteiten toe aan het prijsmodel:

1. **Pickup tijd in zone logica** - Chauffeur ETA meenemen
2. **Minimum fare** - Bodemprijs voor korte stadsritten  
3. **Airport direction balancing** - Asymmetrische luchthaven tarieven
4. **Wachttijdmodel** - Gratis X minuten, daarna premium/minuut
5. **Real utilization in rendementsanalyse** - Shift vs Active ride revenue

---

## 1. Pickup Tijd in Zone Logica (ETA Chauffeur)

### Probleem
Huidige zone pricing kijkt alleen naar afstand tot hub. Als een chauffeur al in de buurt is, zou de positioning fee lager moeten zijn.

### Oplossing
Voeg een **ETA-factor** toe die de positioning fee verlaagt wanneer een chauffeur dichterbij is dan de hub-afstand suggereert.

### Database Wijzigingen
```sql
ALTER TABLE pricing_config ADD COLUMN eta_discount_enabled boolean DEFAULT false;
ALTER TABLE pricing_config ADD COLUMN eta_discount_max_percent numeric DEFAULT 50;
```

### Logica
```text
Als chauffeur ETA < standaard positioning tijd:
  → Korting op positioning fee = (standaard - ETA) / standaard × max_discount%
```

### Impact
- `src/lib/zoneCalculations.ts` - Nieuwe functie `calculateEtaDiscount()`
- `src/lib/pricing.ts` - ETA-korting toepassen op zone fee
- Admin UI voor aan/uit en max korting %

---

## 2. Minimum Fare (Bodemprijs)

### Probleem
Korte stadsritten (1-2 km) zijn niet rendabel met huidige formule.

### Oplossing
Configureerbaar minimum bedrag per zone.

### Database Wijzigingen
```sql
ALTER TABLE zone_pricing_tiers ADD COLUMN minimum_fare numeric DEFAULT NULL;
-- Zone 1 (Gent & Omgeving): €12 minimum
-- Zone 2+: Geen minimum (of hoger)
```

### Logica
```text
calculated_price = MAX(formula_price, zone_minimum_fare)
```

### UI Update
- `PricingZoneTiers.tsx` - Kolom "Min. tarief" toevoegen per zone
- `PricingSimulator.tsx` - Toon warning als minimum fare wordt toegepast

---

## 3. Airport Direction Balancing

### Probleem
Gent → Airport vs Airport → Gent hebben verschillende kostenstructuren:
- **Naar luchthaven**: Chauffeur moet terugrijden (dead mileage)
- **Vanaf luchthaven**: Nieuwe klant waarschijnlijk (back-to-back)

### Oplossing
Aparte toeslagen voor **naar** vs **vanaf** luchthaven.

### Database Wijzigingen
```sql
ALTER TABLE pricing_config ADD COLUMN airport_surcharge_to numeric DEFAULT 20;
ALTER TABLE pricing_config ADD COLUMN airport_surcharge_from numeric DEFAULT 10;
-- Huidige 'airport_surcharge' wordt fallback
```

### Logica
```text
Als pickup = luchthaven:
  → Toeslag = airport_surcharge_from (chauffeur al ter plaatse)
Als destination = luchthaven:
  → Toeslag = airport_surcharge_to (dead mileage terug)
Als beide = luchthaven:
  → Toeslag = airport_surcharge_from (rit binnen luchthaven)
```

### UI Update
- `PricingSurcharges.tsx` - Twee aparte velden voor luchthaven pricing
- Simulator toont welke richting van toepassing is

---

## 4. Wachttijdmodel

### Probleem
Geen compensatie voor wachttijd bij ophalen (vertraagde klant, file).

### Oplossing
Gratis wachttijd + premium tarief per minuut daarna.

### Database Wijzigingen
```sql
ALTER TABLE pricing_config ADD COLUMN free_waiting_minutes integer DEFAULT 10;
ALTER TABLE pricing_config ADD COLUMN waiting_price_per_minute numeric DEFAULT 0.75;
```

### Nieuwe Kolom Rides Table
```sql
ALTER TABLE rides ADD COLUMN actual_waiting_minutes integer DEFAULT 0;
```

### UI Flow
1. Chauffeur app: "Start wachten" knop bij aankomst
2. Automatische timer loopt
3. Bij instappen: wachttijd wordt opgeslagen
4. Na rit: extra kosten berekend en toegevoegd aan prijs

### Logica
```text
billable_waiting = MAX(0, actual_waiting - free_waiting_minutes)
waiting_cost = billable_waiting × waiting_price_per_minute
```

### Componenten
- `PricingBaseTariffs.tsx` - Wachttijd configuratie sectie
- `DriverRideCard.tsx` - Waiting timer component
- Eindafrekening toont wachttijd kost

---

## 5. Real Utilization in Rendementsanalyse

### Probleem
Huidige analyse kijkt alleen naar individuele ritten, niet naar totale shift-efficiëntie.

### Oplossing
Bereken **Shift Revenue** vs **Active Ride Time** ratio.

### Nieuwe Metrics
```text
┌─────────────────────────────────────────────────────────┐
│ Shift Duration         │ 8 uur (van availability)       │
│ Active Ride Time       │ 4.5 uur (∑ ride durations)     │
│ Idle Time              │ 3.5 uur                        │
│ Utilization            │ 56.25%                         │
│ Revenue per Shift Hour │ €42.50                         │
│ Revenue per Active Hr  │ €75.56                         │
└─────────────────────────────────────────────────────────┘
```

### Database View
```sql
CREATE OR REPLACE VIEW driver_utilization_daily AS
SELECT 
  d.id as driver_id,
  DATE(r.completed_at) as date,
  -- Total shift hours from availability
  COALESCE(
    (SELECT SUM(EXTRACT(EPOCH FROM (end_time - start_time))/3600)
     FROM driver_availability da 
     WHERE da.driver_id = d.id 
       AND da.day_of_week = EXTRACT(DOW FROM r.completed_at)
    ), 8) as shift_hours,
  -- Active ride hours
  SUM(r.estimated_duration_minutes) / 60.0 as active_ride_hours,
  -- Revenue
  SUM(r.price) as total_revenue,
  -- Count
  COUNT(r.id) as ride_count
FROM drivers d
LEFT JOIN rides r ON r.driver_id = d.id AND r.status = 'completed'
GROUP BY d.id, DATE(r.completed_at);
```

### UI Componenten
- **Nieuwe tab "Utilization"** in Admin Pricing
- Per-chauffeur utilization dashboard
- Historische trend grafiek

### Hook
```typescript
// src/hooks/useDriverUtilization.ts
export function useDriverUtilization(driverId?: string, dateRange?: DateRange)
```

---

## Technische Details

### Nieuwe Bestanden

| Bestand | Beschrijving |
|---------|--------------|
| `src/hooks/useDriverUtilization.ts` | Hook voor utilization data |
| `src/components/admin/pricing/PricingWaitingTime.tsx` | Wachttijd configuratie |
| `src/components/admin/pricing/PricingUtilization.tsx` | Utilization dashboard |
| `src/components/driver/WaitingTimer.tsx` | Timer component voor chauffeur |

### Aangepaste Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/lib/pricing.ts` | Min fare, directional airport, waiting cost |
| `src/lib/zoneCalculations.ts` | ETA discount functie |
| `src/lib/advancedPricing.ts` | Extended breakdown met nieuwe velden |
| `src/components/admin/pricing/PricingSurcharges.tsx` | Airport direction UI |
| `src/components/admin/pricing/PricingBaseTariffs.tsx` | Waiting time config |
| `src/components/admin/pricing/PricingZoneTiers.tsx` | Min fare per zone |
| `src/components/admin/pricing/PricingSimulator.tsx` | Uitgebreide breakdown |
| `src/pages/admin/AdminPricing.tsx` | Nieuwe Utilization tab |

---

## Database Migratie Samenvatting

```sql
-- 1. Pricing config uitbreidingen
ALTER TABLE pricing_config 
  ADD COLUMN eta_discount_enabled boolean DEFAULT false,
  ADD COLUMN eta_discount_max_percent numeric DEFAULT 50,
  ADD COLUMN airport_surcharge_to numeric DEFAULT 20,
  ADD COLUMN airport_surcharge_from numeric DEFAULT 10,
  ADD COLUMN free_waiting_minutes integer DEFAULT 10,
  ADD COLUMN waiting_price_per_minute numeric DEFAULT 0.75;

-- 2. Zone minimum fare
ALTER TABLE zone_pricing_tiers 
  ADD COLUMN minimum_fare numeric DEFAULT NULL;

-- 3. Rides wachttijd tracking
ALTER TABLE rides 
  ADD COLUMN actual_waiting_minutes integer DEFAULT 0,
  ADD COLUMN waiting_started_at timestamp with time zone,
  ADD COLUMN waiting_cost numeric DEFAULT 0;

-- 4. Utilization view
CREATE VIEW driver_utilization_daily AS ...
```

---

## PriceBreakdown Interface Update

```typescript
export interface PriceBreakdown {
  // Bestaande velden...
  
  // Nieuwe velden:
  minimumFareApplied: boolean;
  minimumFareAmount: number;
  
  airportDirection: 'to' | 'from' | 'within' | null;
  airportSurchargeReason: string;
  
  etaDiscountApplied: boolean;
  etaDiscountAmount: number;
  
  waitingMinutes: number;
  waitingCost: number;
  freeWaitingMinutes: number;
  
  // Utilization (voor analyse)
  estimatedUtilizationImpact: number;
}
```

---

## Implementatie Volgorde

| Stap | Onderdeel | Prioriteit |
|------|-----------|------------|
| 1 | Database migratie (alle nieuwe kolommen) | Kritiek |
| 2 | Minimum fare logica + zone UI | Hoog |
| 3 | Airport direction balancing | Hoog |
| 4 | Wachttijd model (config + berekening) | Medium |
| 5 | Wachttijd timer in chauffeur app | Medium |
| 6 | ETA discount logica | Medium |
| 7 | Utilization view + hook | Laag |
| 8 | Utilization dashboard UI | Laag |

---

## Voorbeeld Prijsberekening (Na Implementatie)

```text
Rit: Gent Centrum → Brussels Airport
Afstand: 65 km | Duur: 55 min | Wachttijd: 15 min

BEREKENING:
├─ Startprijs                    €5.00
├─ Afstand (65km × €1.00)       €65.00
├─ Tijd (55min × €0.75)         €41.25
├─ Zone 3 positioning           €30.00
├─ Airport (naar) toeslag       €20.00
├─ Wachttijd (5min × €0.75)      €3.75
│  └─ (15 min - 10 gratis)
├─ [Minimum fare check: €165 > €12 ✓]
└─────────────────────────────────────
   SUBTOTAAL                   €165.00
   
TOESLAGEN:
├─ Weekendtoeslag (+20%)        €33.00
└─────────────────────────────────────
   TOTAAL                      €198.00

ANALYSE:
├─ Shift uren beschikbaar         8u
├─ Deze rit duur               1.08u
├─ Utilization impact          13.5%
├─ Revenue per active hour    €183.33
└─ Target check: ✓ Alle targets behaald
```
