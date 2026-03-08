

## Prijsengine UI herstructureren per ritmodus

### Probleem

De huidige UI is georganiseerd op technisch vlak (Basis, Toeslagen, Kosten, Dynamisch...) maar de business denkt in **ritmogelijkheden**: Route, Per Uur, Luchthaven. Instellingen die bij één ritmodus horen zijn verspreid over meerdere tabs.

### Nieuwe tabstructuur

```text
Huidige tabs (10):                  Nieuwe tabs (8):
─────────────────                   ────────────────
Basis                          →    Route Tarieven
Toeslagen                      →    (nacht/weekend/peak → Route Tarieven)
Kosten                         →    Uurboekingen (nieuw, uit business_bookings_config)
Hubs                           →    Luchthaven (airport surcharges + presets)
Zones                          →    Zones & Hubs (samengevoegd)
Dynamisch                      →    Wachttijd (ongewijzigd)
Wachttijd                      →    Dynamisch & Kosten (samengevoegd)
Rendement                      →    Rendement (ongewijzigd)
Bezetting
Rapportage
```

### Tab-inhoud per tab

#### 1. Route Tarieven (🚗)
Alles wat een standaard A→B rit bepaalt:
- Startprijs, prijs/km, prijs/min (uit huidige `PricingBaseTariffs`)
- Nacht-, weekend- en piekurentoeslag (uit huidige `PricingSurcharges` — tijdsgebonden deel)
- Minimumtarief info
- Voorbeeldberekening

#### 2. Uurboekingen (🕐)
Nieuw component `PricingHourlyBlocks.tsx`:
- Tabel met uurblokken uit `business_bookings_config` (2u=€180, 3u=€270, etc.)
- Extra uurtarief (€85/u)
- Chauffeur-only rate
- CRUD op de blokken (data komt al uit bestaande tabel)

#### 3. Luchthaven (✈️)
Samenvoeging van luchthaventarieven:
- Directionele surcharges (naar/van) — uit huidige `PricingSurcharges`
- Airport presets tabel (Zaventem €145, Charleroi €195, etc.)
- 2.25x ophaal-multiplier uitleg
- Luchthaven-specifieke wachttijd (30 min gratis)

#### 4. Zones & Hubs (📍)
Samenvoeging van huidige `PricingHubs` + `PricingZoneTiers`:
- Hub locaties beheer
- Zone tarieven met positioneringskosten
- Visueel overzicht zone → minimumtarief → positioneringskost

#### 5. Wachttijd (⏱️)
Ongewijzigd — `PricingWaitingTime` + `PricingWaitingReport`

#### 6. Dynamisch & Kosten (📊)
Samenvoeging van `PricingDynamicFactors` + `PricingOperationalCosts`:
- Surge pricing
- Risicofactoren (verkeer, weer, evenement)
- Repositionering (HQ, lege km)
- Variabele kosten (brandstof, onderhoud, banden, afschrijving)
- Vaste kosten (chauffeur, verzekering, platform, licenties)

#### 7. Rendement (🎯)
Ongewijzigd — `PricingProfitability` + `PricingUtilization`

### Wijzigingen per bestand

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/admin/AdminPricing.tsx` | Tabs herstructureren: 8 tabs i.p.v. 10, nieuwe groupering |
| `src/components/admin/pricing/PricingRouteTariffs.tsx` | **Nieuw** — combineert basistarieven + tijdstoeslagen |
| `src/components/admin/pricing/PricingHourlyBlocks.tsx` | **Nieuw** — CRUD voor uurblokken uit `business_bookings_config` |
| `src/components/admin/pricing/PricingAirport.tsx` | **Nieuw** — combineert luchthavensurcharges + presets + wachttijd |
| `src/components/admin/pricing/PricingZonesHubs.tsx` | **Nieuw** — combineert `PricingHubs` + `PricingZoneTiers` |
| `src/components/admin/pricing/PricingCostsDynamic.tsx` | **Nieuw** — combineert `PricingOperationalCosts` + `PricingDynamicFactors` |

### Wat niet wijzigt
- Alle prijswaarden en database-records blijven exact behouden
- `PricingSimulator` onderaan blijft ongewijzigd (heeft al route/hourly/airport tabs)
- `PricingWaitingTime`, `PricingProfitability`, `PricingUtilization`, `PricingWaitingReport` worden hergebruikt
- Bestaande componenten worden niet verwijderd (kunnen later opgeruimd worden)

