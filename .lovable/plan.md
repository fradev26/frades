

## Analyse: Twee Prijsengines, Eén Waarheid

Er bestaan momenteel twee gescheiden prijsberekeningen die uit sync zijn:

| Feature | Server (`calculate-price`) | Client (`advancedPricing.ts` simulator) |
|---------|:-:|:-:|
| Route modus (basis+km+min) | ✓ | ✓ |
| Uurboekingen | Simpel (rate×uren) | — |
| Luchthavenservice | Flat + 2.25x | — |
| **Directionele luchthavensurcharge** (to/from) | — | ✓ |
| **Wachttijdberekening** | — | ✓ |
| **ETA-korting** | — | ✓ |
| **Nacht/weekend/surge** | Basis | Uitgebreid |
| **Rendementsanalyse** | — | ✓ |
| Zone positionering | ✓ | ✓ |
| Minimum tarief | ✓ | ✓ |
| Business account check | ✓ | — |

**Bedrijfsregels die nergens juist leven:**
- Uurblokken (2u=€180, 3u=€270 etc.) — server gebruikt simpel `rate×uren`
- Wachttijd: regels zeggen €20/kwartier, config zegt €0.75/min
- Luchthaventoeslag verschilt per richting maar server gebruikt 1 vast bedrag

## Plan: Server als Single Source of Truth, Simulator als Spiegel

### 1. Server `calculate-price` verrijken met ontbrekende features

Breng de sterke punten van de client-side engine naar de server:

- **Directionele luchthavensurcharge**: `airport_surcharge_to` en `airport_surcharge_from` uit `pricing_config` gebruiken (kolommen bestaan al)
- **Wachttijdberekening**: `free_waiting_minutes` + `waiting_price_per_minute` toevoegen aan route-berekening
- **ETA-korting**: optionele `driverEtaMinutes` parameter, korting op positioneringskost
- **Uurblokken**: `business_bookings_config` tabel raadplegen voor correcte blokprijzen in plaats van simpel `rate×uren`

### 2. Simulator uitbreiden met hourly + airport modus

De admin-simulator ondersteunt nu alleen route-modus. Toevoegen:

- **Modus-selector**: Route / Per Uur / Luchthaven tabs
- **Per Uur**: duur-selector, eigen voertuig toggle, blokprijzen tonen
- **Luchthaven**: richting (naar/van), vaste luchthavenprijzen, 2.25x multiplier

### 3. Wachttijdregels syncen met bedrijfsregels

De huidige config heeft `free_waiting_minutes=10` en `waiting_price_per_minute=0.75`. De bedrijfsregels specificeren:
- Standaard: 15 min gratis, daarna €20/kwartier (= €1.33/min, per begonnen kwartier)
- Luchthaven: 30 min gratis

Optie: een `airport_free_waiting_minutes` kolom toevoegen aan `pricing_config`, of de bestaande waarden aanpassen naar de bedrijfsregels.

### 4. Client `advancedPricing.ts` als admin-only analyse-laag behouden

De rendementsanalyse (operationele kosten, dead mileage, marges) is puur admin-inzicht. Dit blijft client-side en hoeft niet naar de server. De simulator roept straks de server aan voor de **prijs**, en doet de **analyse** lokaal eromheen.

### Bestanden die wijzigen

| Bestand | Wijziging |
|---------|-----------|
| `supabase/functions/calculate-price/index.ts` | Directionele airport, wachttijd, ETA-korting, uurblokken uit `business_bookings_config` |
| `src/components/admin/pricing/PricingSimulator.tsx` | Modus-selector (route/hourly/airport), server-call optie |
| `src/lib/advancedPricing.ts` | Hourly + airport modus toevoegen voor lokale simulatie |
| `supabase/migrations/` | `airport_free_waiting_minutes` kolom op `pricing_config` |

### Wat niet wijzigt
- Alle huidige prijzen in `pricing_config` en `zone_pricing_tiers` blijven exact behouden
- Bestaande API-interface (`ServerPriceBreakdown`) blijft backwards-compatible (extra velden worden toegevoegd, geen verwijderingen)

