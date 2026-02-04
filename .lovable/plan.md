
# Plan: Strategische Dynamische Prijsengine

## Samenvatting

Dit plan transformeert de huidige eenvoudige prijscalculator naar een geavanceerde, strategische prijsengine die rekening houdt met operationele kosten, repositionering, vraag/aanbod dynamiek en rendementsoptimalisatie.

## Huidige Situatie

```text
┌─────────────────────────────────────────────────────────────────┐
│  HUIDIGE PRIJSFORMULE                                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Ritprijs = Startprijs                                          │
│           + (afstand × prijs_per_km)                            │
│           + (duur × prijs_per_minuut)                           │
│           + nachttoeslag %                                      │
│           + weekendtoeslag %                                    │
│           + luchthaventoeslag €                                 │
│                                                                  │
│  7 configureerbare parameters                                   │
│  Geen operationele kostenbewaking                               │
│  Geen rendementsanalyse                                         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Gewenste Situatie

```text
┌─────────────────────────────────────────────────────────────────┐
│  NIEUWE STRATEGISCHE PRIJSFORMULE                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Ritprijs = (Startprijs                                         │
│            + afstand × prijs_per_km                             │
│            + duur × prijs_per_min                               │
│            + repositioneringskost                               │
│            + dead_mileage_factor)                               │
│            × zone_multiplier                                    │
│            × surge_multiplier                                   │
│            × risico_multipliers                                 │
│            + toeslagen                                          │
│                                                                  │
│  30+ configureerbare parameters                                 │
│  Volledige operationele kostenbewaking                          │
│  Real-time rendementsanalyse dashboard                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Architectuur Overzicht

De Admin Pricing pagina wordt herwerkt naar een tabbed interface met 6 secties:

| Tab | Inhoud |
|-----|--------|
| **Basistarieven** | Startprijs, km-tarief, minuuttarief, uurtarief |
| **Toeslagen** | Nacht, weekend, luchthaven, piekuren |
| **Operationele Kosten** | Variabele en vaste kosten per km/uur |
| **Zones & Hotspots** | Zone configuratie met vraag/aanbod scores |
| **Dynamische Factoren** | Surge pricing, risico multipliers |
| **Rendement** | Minimale marges, chauffeurs €/uur targets, simulatie |

## Technische Implementatie

### 1. Database Schema Uitbreiding

Nieuwe kolommen toevoegen aan `pricing_config` tabel:

**Operationele Kosten - Variabel (per km):**
- `fuel_cost_per_km` - Brandstof/elektriciteit kost
- `maintenance_cost_per_km` - Onderhoudskost
- `tire_wear_per_km` - Bandenslijtage
- `depreciation_per_km` - Afschrijving

**Operationele Kosten - Vast (per uur):**
- `driver_cost_per_hour` - Chauffeurskost
- `insurance_cost_per_hour` - Verzekeringskost
- `platform_cost_per_hour` - Platformkost
- `license_cost_per_hour` - Licentiekost

**Repositionering:**
- `hq_location` - JSON met lat/lng coördinaten
- `empty_km_cost` - Kost per lege km
- `base_new_ride_probability` - Basiskans op nieuwe rit (0-1)

**Surge Pricing:**
- `min_surge_multiplier` - Minimum surge (bv. 1.0)
- `max_surge_multiplier` - Maximum surge (bv. 2.5)
- `surge_enabled` - Boolean aan/uit

**Risico Factoren:**
- `traffic_factor` - Verkeersmultiplier
- `weather_factor` - Weerfactor
- `event_factor` - Evenementenfactor
- `peak_hour_factor` - Piekurenfactor

**Rendementstargets:**
- `min_driver_revenue_per_hour` - Minimum €/uur chauffeur
- `min_business_margin_percent` - Minimum bedrijfsmarge %
- `target_profit_per_ride` - Streefwinst per rit

**Nieuwe tabel: `pricing_zones`**
| Kolom | Type | Beschrijving |
|-------|------|--------------|
| `id` | uuid | Primaire sleutel |
| `pricing_config_id` | uuid | FK naar pricing_config |
| `name` | text | Zone naam (bv. "Gent Centrum") |
| `coordinates` | jsonb | Polygoon coördinaten |
| `demand_score` | numeric | Vraagscore 0-10 |
| `supply_score` | numeric | Aanbodscore 0-10 |
| `multiplier` | numeric | Prijsmultiplier |
| `new_ride_probability` | numeric | Kans op nieuwe rit in zone |

### 2. Nieuwe Prijsberekening Logica

De bestaande `src/lib/pricing.ts` wordt uitgebreid met nieuwe functies:

```typescript
// Nieuwe interfaces
interface AdvancedPriceCalculation {
  // Basisprijs componenten
  basePrice: number;
  distancePrice: number;
  timePrice: number;
  
  // Operationele kosten
  variableCosts: number;
  fixedCosts: number;
  totalOperationalCost: number;
  
  // Repositionering
  repositioningCost: number;
  deadMileagePercent: number;
  
  // Multipliers
  zoneMultiplier: number;
  surgeMultiplier: number;
  riskMultiplier: number;
  
  // Toeslagen
  nightSurcharge: number;
  weekendSurcharge: number;
  airportSurcharge: number;
  peakHourSurcharge: number;
  
  // Eindprijs
  totalPrice: number;
  
  // Rendementsanalyse
  grossProfit: number;
  netProfit: number;
  businessMarginPercent: number;
  driverRevenuePerHour: number;
  meetsTargets: boolean;
  warnings: string[];
}

// Repositioneringskost berekening
function calculateRepositioningCost(
  dropoffLat: number,
  dropoffLng: number,
  hqLocation: { lat: number; lng: number },
  emptyKmCost: number,
  newRideProbability: number
): number {
  const distanceToHQ = calculateDistance(dropoffLat, dropoffLng, hqLocation);
  return distanceToHQ * emptyKmCost * (1 - newRideProbability);
}

// Dead mileage factor
function calculateDeadMileageFactor(
  rideDistance: number,
  returnDistance: number
): number {
  return returnDistance / (rideDistance + returnDistance);
}

// Zone factor
function getZoneFactor(
  location: { lat: number; lng: number },
  zones: PricingZone[]
): number {
  const zone = findZoneForLocation(location, zones);
  if (!zone) return 1.0;
  return zone.demand_score / zone.supply_score;
}
```

### 3. UI Componenten

**Nieuwe componenten te maken:**

| Component | Functie |
|-----------|---------|
| `PricingBaseTariffs.tsx` | Basistarieven sectie |
| `PricingSurcharges.tsx` | Toeslagen configuratie |
| `PricingOperationalCosts.tsx` | Kosten per km/uur |
| `PricingZones.tsx` | Zone beheer met kaart |
| `PricingDynamicFactors.tsx` | Surge en risico settings |
| `PricingProfitability.tsx` | Rendement dashboard + simulatie |
| `PricingSimulator.tsx` | Test prijsberekeningen |

**UI Structuur:**

```text
┌─────────────────────────────────────────────────────────────────┐
│  ADMIN PRIJZEN                                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  [Basis] [Toeslagen] [Kosten] [Zones] [Dynamisch] [Rendement]   │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                                                          │   │
│  │  TAB CONTENT                                             │   │
│  │                                                          │   │
│  │  Elk veld met label, input en eenheid (€, %, km, uur)   │   │
│  │                                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  PRIJS SIMULATOR (altijd zichtbaar onderaan)            │   │
│  │                                                          │   │
│  │  Van: [________] Tot: [________] Datum: [___] Tijd: [_] │   │
│  │                                                          │   │
│  │  RESULTAAT:                                              │   │
│  │  ├─ Basisprijs:      €15,00                             │   │
│  │  ├─ Afstand:         €25,00 (10km × €2,50)              │   │
│  │  ├─ Tijd:            €12,50 (25min × €0,50)             │   │
│  │  ├─ Repositionering: €8,00                              │   │
│  │  ├─ Zone factor:     ×1.2 (hoge vraag)                  │   │
│  │  ├─ Surge:           ×1.0                               │   │
│  │  ├─ Nachttoeslag:    €0,00                              │   │
│  │  └─ TOTAAL:          €72,60                             │   │
│  │                                                          │   │
│  │  RENDEMENT:                                              │   │
│  │  ├─ Operationele kost: €28,40                           │   │
│  │  ├─ Bruto winst:       €44,20                           │   │
│  │  ├─ Netto winst:       €32,15                           │   │
│  │  ├─ Marge:             44%  ✅                          │   │
│  │  └─ Chauffeur €/uur:   €38,00  ✅                       │   │
│  │                                                          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 4. Rendement Dashboard

De rendement tab toont:

**KPI Cards:**
- Gemiddelde winst per rit
- Gemiddelde marge %
- Dead mileage % gemiddeld
- Chauffeur €/uur gemiddeld

**Waarschuwingssysteem:**
Als configuratie onder targets komt:
- Rode rand rond de configuratie card
- Warning badges bij specifieke velden
- Suggesties voor verbetering

### 5. Zones Beheer

```text
┌─────────────────────────────────────────────────────────────────┐
│  ZONES                                                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────┐  ┌─────────────────────────────────┐ │
│  │                      │  │  Zone Details                    │ │
│  │   [Kaart met zones]  │  │                                  │ │
│  │                      │  │  Naam: [Gent Centrum___________] │ │
│  │   ○ Gent Centrum     │  │  Vraagscore: [8___] /10         │ │
│  │   ○ Luchthaven       │  │  Aanbodscore: [5___] /10        │ │
│  │   ○ Industriezone    │  │  Multiplier: [1.6_] ×           │ │
│  │                      │  │  Nieuwe rit kans: [45__] %      │ │
│  │                      │  │                                  │ │
│  │                      │  │  [Opslaan]  [Verwijderen]       │ │
│  └──────────────────────┘  └─────────────────────────────────┘ │
│                                                                  │
│  [+ Nieuwe Zone]                                                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Bestanden te Wijzigen/Maken

| Bestand | Actie | Beschrijving |
|---------|-------|--------------|
| Database migratie | Nieuw | Uitbreiden pricing_config + pricing_zones |
| `src/lib/pricing.ts` | Uitbreiden | Nieuwe berekeninfuncties toevoegen |
| `src/hooks/usePricing.ts` | Uitbreiden | CRUD voor zones, uitgebreide types |
| `src/pages/admin/AdminPricing.tsx` | Herschrijven | Tabbed interface |
| `src/components/admin/pricing/PricingBaseTariffs.tsx` | Nieuw | Basis tarieven tab |
| `src/components/admin/pricing/PricingSurcharges.tsx` | Nieuw | Toeslagen tab |
| `src/components/admin/pricing/PricingOperationalCosts.tsx` | Nieuw | Kosten tab |
| `src/components/admin/pricing/PricingZones.tsx` | Nieuw | Zones beheer |
| `src/components/admin/pricing/PricingDynamicFactors.tsx` | Nieuw | Surge/risico tab |
| `src/components/admin/pricing/PricingProfitability.tsx` | Nieuw | Rendement tab |
| `src/components/admin/pricing/PricingSimulator.tsx` | Nieuw | Prijs simulator |
| `src/components/booking/steps/VehicleStep.tsx` | Optioneel | Uitbreiden voor geavanceerde prijzen |

## Implementatie Volgorde

1. **Database migratie** - Schema uitbreiden met nieuwe kolommen en zones tabel
2. **Type definities** - TypeScript interfaces voor nieuwe data
3. **Pricing logica** - Uitbreiden van `src/lib/pricing.ts`
4. **Hooks** - Uitbreiden van `usePricing.ts` voor nieuwe queries/mutaties
5. **UI Componenten** - Bouwen van alle tab componenten
6. **Admin pagina** - Herschrijven met tabbed interface
7. **Simulator** - Interactieve test tool
8. **Booking integratie** - Optioneel: tonen van meer prijsdetails aan klant

## Backward Compatibility

De bestaande prijsberekening blijft werken:
- Alle nieuwe velden krijgen defaults (1.0 voor multipliers, 0 voor kosten)
- De booking flow gebruikt dezelfde `calculatePrice` functie
- Zones zijn optioneel - zonder zones geldt multiplier 1.0

## Fallback bij Ontbrekende Data

Als geavanceerde parameters niet zijn geconfigureerd:
- Geen repositioneringskost (HQ locatie null)
- Surge multiplier = 1.0
- Zone multiplier = 1.0
- Risico factoren = 1.0
- Operationele kosten = 0 (geen rendementsanalyse)
