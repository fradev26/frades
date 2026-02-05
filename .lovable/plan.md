
# Plan: Los de prijslogica volledig op (Prioriteit Hoog → Laag)

## Overzicht Probleem
De codebase bevat alle benodigde prijslogica (wachttijd, directionale luchthaven toeslagen, minimum tarief, ETA-korting, utilization), maar de database schema mist kritieke kolommen. Dit veroorzaakt runtime errors en incomplete functionaliteit.

## Implementatievolgorde (Prioriteit)

### 🔴 KRITIEK - Stap 1: Database Schema Migratie
**Duurtijd:** ~15 min  
**Impact:** Maakt alle volgende stappen mogelijk

#### 1.1 Pricing Config Uitbreidingen
```sql
ALTER TABLE pricing_config ADD COLUMN (
  free_waiting_minutes integer DEFAULT 10,
  waiting_price_per_minute numeric DEFAULT 0.75,
  airport_surcharge_to numeric DEFAULT 20,
  airport_surcharge_from numeric DEFAULT 10,
  eta_discount_enabled boolean DEFAULT false,
  eta_discount_max_percent numeric DEFAULT 50
)
```

#### 1.2 Zone Pricing Tiers - Minimum Fare
```sql
ALTER TABLE zone_pricing_tiers ADD COLUMN (
  minimum_fare numeric DEFAULT NULL
)
```

#### 1.3 Rides - Wachttijd Tracking
```sql
ALTER TABLE rides ADD COLUMN (
  actual_waiting_minutes integer DEFAULT 0,
  waiting_started_at timestamp with time zone,
  waiting_cost numeric DEFAULT 0
)
```

**Status Check**: Na deze migratie zullen alle database-reads en -writes werkend zijn.

---

### 🟠 HOOG - Stap 2: Admin UI Componenten Validatie
**Duurtijd:** ~10 min  
**Status:** Componenten zijn al gemaakt, controleer integratie

**Bestaande Componenten:**
- ✅ `PricingWaitingTime.tsx` - Configuratie voor gratis/betaalde wachttijd
- ✅ `PricingZoneTiers.tsx` - Minimum tarief per zone met UI
- ✅ `PricingSurcharges.tsx` - Directionale luchthaven tarieven (naar/vanaf)
- ✅ `PricingSimulator.tsx` - Volledige breakdown met alle factoren
- ✅ `PricingUtilization.tsx` - Dashboard voor shift vs actieve rijdtijd

**Te Doen:**
- Controleer dat `PricingBaseTariffs.tsx` geen updates nodig heeft
- Verifieer dat `AdminPricing.tsx` alle tabs correct wired zijn
- Test dat de update hooks correct naar pricing_config en zone_pricing_tiers schrijven

---

### 🟠 HOOG - Stap 3: Driver App - Wachttijd Timer
**Duurtijd:** ~20 min  
**Impact:** Chauffeurs kunnen wachttijd registreren

**Implementatie:**
1. Maak `src/components/driver/WaitingTimer.tsx`:
   - Start/stop buttons bij aankomst
   - Visuele timer countdown
   - Automatische tracking van minuten
   
2. Update `src/components/driver/DriverRideCard.tsx`:
   - Voeg WaitingTimer component toe als ride status = 'assigned'
   - Sla `actual_waiting_minutes` op naar database bij rit-start

3. Update `src/lib/advancedPricing.ts`:
   - Voeg `actualWaitingMinutes` toe aan `PriceCalculationParams`
   - Wachttijd wordt al berekend in `calculateAdvancedPrice()` (regel 364-372)

---

### 🟡 MEDIUM - Stap 4: Booking Wizard - Wachttijd UI
**Duurtijd:** ~15 min  
**Impact:** Klanten zien transparante wachttijd kosten

**Implementatie:**
1. Update `src/components/booking/PriceEstimate.tsx`:
   - Voeg "Wachttijd" lijn toe (toon €0 als geen wachttijd ingesteld)
   - Tooltip: "Eerste 10 minuten gratis, daarna €0.75/min"

2. Update Terms.tsx (al gedaan in vorige stap):
   - Voeg wachttijd verklaring toe aan Section 5

---

### 🟡 MEDIUM - Stap 5: Utilization Dashboard Deployment
**Duurtijd:** ~5 min  
**Status:** Component is al gemaakt

**Te Doen:**
- `PricingUtilization.tsx` is al beschikbaar in admin
- Verifieer dat `get_driver_utilization()` database function correct werkt
- Test de grafieken met historische data

---

### 🟢 LAAG - Stap 6: ETA-Discount Logic (Chauffeur Proximity)
**Duurtijd:** ~15 min  
**Impact:** Positioneringskosten automatisch verlaagd als chauffeur dichtbij

**Status:** Logic is al in `advancedPricing.ts` (regel 340-357)

**Te Doen:**
1. Maak `src/hooks/useDriverEta.ts`:
   - Query driver locatie en geschatte aankomsttijd
   - Zend `driverEtaMinutes` naar price calculator

2. Update booking flow:
   - Pas ETA mee in prijs wanneer chauffeur gekoppeld is

---

## Gedetailleerde Technische Specificaties

### Database Kolommen Detail

```typescript
// pricing_config - Wachttijd (standaard 10 min gratis, dan €0.75/min)
free_waiting_minutes: 10
waiting_price_per_minute: 0.75

// pricing_config - Luchthaven (richting-afhankelijk)
airport_surcharge_to: 20     // Naar luchthaven (dead mileage)
airport_surcharge_from: 10   // Vanaf/intern luchthaven (back-to-back)

// pricing_config - ETA-korting
eta_discount_enabled: false
eta_discount_max_percent: 50

// zone_pricing_tiers - Minimum tarief
minimum_fare: NULL (kan per zone ingesteld)

// rides - Wachttijd tracking
actual_waiting_minutes: 0
waiting_started_at: null
waiting_cost: 0
```

### Code Integration Points

| Bestand | Kolom | Gebruik |
|---------|-------|---------|
| `advancedPricing.ts` | `free_waiting_minutes`, `waiting_price_per_minute` | Lijn 365-372: billable waiting berekening |
| `advancedPricing.ts` | `airport_surcharge_to/from` | Lijn 443-473: directionale airport logic |
| `advancedPricing.ts` | `eta_discount_enabled`, `eta_discount_max_percent` | Lijn 340-357: ETA-gebaseerde korting |
| `advancedPricing.ts` | `minimum_fare` (van zone_tiers) | Lijn 481-493: minimum tarief check |
| `PricingSimulator.tsx` | Alle bovenstaan | Lijn 77+: volledige breakdown weergave |

### Prijs Voorbeeld Na Implementatie

```
Rit: Gent → Brussels Airport (65 km, 55 min, 8 min wachttijd, maandag)

BEREKENING:
├─ Startprijs                    €5.00
├─ Afstand (65km × €1.00)       €65.00
├─ Tijd (55min × €0.75)         €41.25
├─ Zone 3 positioning           €30.00
├─ Airport (naar) toeslag       €20.00
├─ Wachttijd (0 min)             €0.00  (8 < 10 gratis)
├─ [Minimum fare: €161.25 > €12 ✓]
└─────────────────────────────────────
   SUBTOTAAL                   €161.25
   
TOESLAGEN:
└─ Geen (weekdag, dag)              €0.00
─────────────────────────────────────
   TOTAAL                      €161.25
```

## Implementatie Sequencing

```mermaid
graph TD
    A["1. Database Migration<br/>(pricing_config + zone_tiers + rides)"]
    B["2. Admin UI Tests<br/>(PricingWaitingTime, PricingSurcharges, etc)"]
    C["3. Driver App Timer<br/>(WaitingTimer component)"]
    D["4. Booking UI<br/>(Price estimate wachttijd)"]
    E["5. Utilization Dashboard<br/>(Live deployment)"]
    F["6. ETA-Discount<br/>(Chauffeur proximity)"]
    
    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
```

## Checklist per Stap

### ✅ Stap 1: Database
- [ ] Run migration (pricing_config kolommen)
- [ ] Run migration (zone_pricing_tiers minimum_fare)
- [ ] Run migration (rides wachttijd kolommen)
- [ ] Verify `src/integrations/supabase/types.ts` gegenereerd met nieuwe types

### ✅ Stap 2: Admin UI
- [ ] Test `PricingWaitingTime` wachttijd save
- [ ] Test `PricingSurcharges` airport directional save
- [ ] Test `PricingZoneTiers` minimum_fare per zone
- [ ] Voer test-rit uit in simulator
- [ ] Verificatie Terms.tsx laat alle correct zien

### ✅ Stap 3-6: App Features
- [ ] Driver timer werkt
- [ ] Booking wachttijd zichtbaar
- [ ] Utilization dashboard live
- [ ] ETA-discount actief

## Waarschuwingen & Edge Cases

⚠️ **Backward Compatibility**
- Bestaande rides hebben `actual_waiting_minutes = 0` (default)
- Prijs berekening gebruikt `free_waiting_minutes` default van 10
- Geen migratie nodig van bestaande data

⚠️ **Luchthaven Logica**
- `airport_surcharge_to` geldt bij bestemming = airport
- `airport_surcharge_from` geldt bij pickup = airport
- Bij beide = airport, gebruikt `airport_surcharge_from` (laagste)

⚠️ **ETA-Discount Disabled by Default**
- Feature ligt klaar in code, maar is uitgeschakeld
- Admin moet manueel activeren via `eta_discount_enabled` toggle

⚠️ **Performance**
- Utilization query (`get_driver_utilization`) is O(n) maar gig ingesteld
- Wachttijd timer staat alleen op driver-side, geen real-time sync nodig

