

# Plan: Zonegebaseerde Prijsstructuur met Multi-Hub Systeem

## Samenvatting

Dit plan implementeert een complete zonegebaseerde prijsstructuur met automatische hub-selectie (Gent of Kortrijk) en positioneringstoeslagen per zone.

---

## Huidige Situatie vs. Nieuw Systeem

| Aspect | Huidig | Nieuw |
|--------|--------|-------|
| Hub systeem | Enkele HQ locatie (manueel) | Dubbele hub (Gent + Kortrijk) |
| Zone logica | Cirkel-radius per zone | Afstand-gebaseerde zones (0-20, 20-40, 40-65, 65-90, 90+ km) |
| Toeslag berekening | Zone multiplier × prijs | Vaste positioneringskost per zone |
| Hub selectie | Geen | Automatisch dichtstbijzijnde hub |

---

## Database Wijzigingen

### Nieuwe tabel: `hub_locations`

| Kolom | Type | Beschrijving |
|-------|------|--------------|
| `id` | uuid | Primary key |
| `name` | text | "Gent", "Kortrijk" |
| `lat` | numeric | Latitude |
| `lng` | numeric | Longitude |
| `is_active` | boolean | Hub actief? |

### Nieuwe tabel: `zone_pricing_tiers`

| Kolom | Type | Beschrijving |
|-------|------|--------------|
| `id` | uuid | Primary key |
| `zone_number` | integer | 1-5 |
| `zone_name` | text | "Kerngebied", "Uitgebreide Servicezone", etc. |
| `min_distance_km` | numeric | Minimum afstand |
| `max_distance_km` | numeric | Maximum afstand (NULL voor zone 5) |
| `positioning_fee` | numeric | €0, €15, €30, €50, NULL |
| `requires_quote` | boolean | Zone 5 = true |
| `is_active` | boolean | Zone actief? |

### Standaard data:

```text
Zone 1: 0-20km, €0 toeslag
Zone 2: 20-40km, €15 toeslag
Zone 3: 40-65km, €30 toeslag
Zone 4: 65-90km, €50 toeslag
Zone 5: >90km, enkel op offerte
```

---

## Prijslogica Update

### Nieuwe formule:

```text
Totale Prijs =
  Basisprijs
  + (Ritafstand × km-prijs)
  + (Reistijd × minuutprijs)
  + Zone Positioneringskost       ← NIEUW
  + Eventuele Luchthaventoeslag
  + Nacht/Weekend Toeslagen
```

### Hub-selectie algoritme:

```typescript
function getNearestHub(pickupLat, pickupLng, hubs) {
  // Bereken afstand tot elke hub
  // Selecteer hub met kleinste afstand
  return { hub, distanceKm };
}

function getZoneTier(distanceKm, zones) {
  // Zone 1: 0-20km
  // Zone 2: 20-40km
  // etc.
  return matchingZone;
}
```

---

## Bestanden die worden aangepast

| Bestand | Wijziging |
|---------|-----------|
| `src/lib/advancedPricing.ts` | Nieuwe functies voor hub-selectie en zone-toeslag |
| `src/hooks/useHubLocations.ts` | **NIEUW** - Hook voor hub data |
| `src/hooks/useZonePricingTiers.ts` | **NIEUW** - Hook voor zone configuratie |
| `src/components/admin/pricing/PricingHubs.tsx` | **NIEUW** - Admin UI voor hubs beheer |
| `src/components/admin/pricing/PricingZoneTiers.tsx` | **NIEUW** - Admin UI voor zone tarieven |
| `src/pages/admin/Pricing.tsx` | Nieuwe tabs toevoegen |
| Booking wizard | Zone toeslag in prijsberekening tonen |

---

## Admin Interface

### Nieuwe tab: "Hubs"
- Lijst van operationele hubs (Gent, Kortrijk)
- Coördinaten configureren
- Hub activeren/deactiveren

### Nieuwe tab: "Zone Tarieven"
- 5 zones met afstandsranges
- Positioneringskosten per zone
- Zone 5 markeren als "alleen op offerte"

---

## Klant-zichtbare Impact

### Booking wizard:
```text
Ritprijs berekening:
├── Basisprijs:          €5,00
├── Afstand (25km):      €25,00
├── Tijd (30min):        €22,50
├── Zone 2 toeslag:      €15,00  ← NIEUW
├── Weekendtoeslag:      €13,50
└── Totaal:              €81,00
```

### Offerteformulier (Zone 5):
Voor locaties >90km van beide hubs wordt automatisch een offerteformulier getoond i.p.v. directe boeking.

---

## Technische Details

### Hub Coördinaten:

| Hub | Latitude | Longitude |
|-----|----------|-----------|
| Gent | 51.0543 | 3.7174 |
| Kortrijk | 50.8279 | 3.2652 |

### Zone Grenzen:

| Zone | Afstand | Toeslag | Status |
|------|---------|---------|--------|
| 1 - Kerngebied | 0-20km | €0 | Standaard |
| 2 - Uitgebreid | 20-40km | €15 | Actief |
| 3 - Prioritair | 40-65km | €30 | Actief |
| 4 - Premium | 65-90km | €50 | Actief |
| 5 - Offerte | >90km | N/A | Alleen offerte |

---

## Fasering

| Fase | Onderdeel | Status |
|------|-----------|--------|
| 1 | Database tabellen + migratie | ✅ Voltooid |
| 2 | Backend hooks + prijslogica | ✅ Voltooid |
| 3 | Admin interface voor hubs en zones | ✅ Voltooid |
| 4 | Booking wizard integratie | ⏳ Nog te doen |
| 5 | Zone 5 offerte-flow | ⏳ Nog te doen |

---

## Voordelen

| Aspect | Verbetering |
|--------|-------------|
| Eerlijke pricing | Aanrijkosten worden transparant doorberekend |
| Dispatch | Automatische hub-selectie optimaliseert chauffeurinzet |
| Schaalbaarheid | Eenvoudig extra hubs toevoegen (Brugge, Antwerpen) |
| Flexibiliteit | Zones en tarieven aanpasbaar via admin panel |

