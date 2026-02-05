

# Plan: Dynamische Prijsweergave vanuit Database

## Huidige Situatie

De prijzen op de website zijn momenteel **hardcoded** en niet verbonden met de admin prijsconfiguratie:

| Locatie | Huidige waarde | Database waarde |
|---------|---------------|-----------------|
| `Index.tsx` - Luchthaven Transfers | €65 | Berekening nodig |
| `Index.tsx` - Privé Chauffeur | €35/uur | €150/uur (hourly_rate) |
| `Index.tsx` - Horeca & Evenementen | €45/uur | €150/uur (hourly_rate) |
| `Terms.tsx` - Annuleringskosten | €20,00 | Niet in DB |
| `Terms.tsx` - No-show kosten | €30,00 | Niet in DB |

**Probleem:** Als je prijzen aanpast in het admin panel, worden deze niet automatisch gereflecteerd op de publieke pagina's.

---

## Voorgestelde Oplossing

### Fase 1: Index.tsx - Dynamische Serviceprijzen

**Wijzigingen:**

1. Import `usePricingConfig` hook
2. Bereken dynamische startprijzen op basis van database:
   - **Luchthaven Transfer**: `base_price + (gemiddelde_afstand × price_per_km) + airport_surcharge`
   - **Privé Chauffeur**: `hourly_rate` direct uit database
   - **Horeca & Events**: `hourly_rate` direct uit database

```typescript
// Voorbeeld berekening
const { data: pricing } = usePricingConfig();

const airportStartingPrice = pricing 
  ? `€${Math.round(pricing.base_price + (50 * pricing.price_per_km) + (pricing.airport_surcharge || 0))}`
  : "€65";

const hourlyPrice = pricing?.hourly_rate 
  ? `€${pricing.hourly_rate}/uur`
  : "€150/uur";
```

### Fase 2: Database Uitbreiding voor Kosten

**Nieuwe velden in `pricing_config` tabel:**

| Veld | Type | Standaard | Beschrijving |
|------|------|-----------|--------------|
| `cancellation_fee` | numeric | 20.00 | Annuleringskosten <2u |
| `no_show_fee` | numeric | 30.00 | No-show kosten |

### Fase 3: Terms.tsx - Dynamische Kostenweergave

**Wijzigingen:**

1. Import `usePricingConfig` hook
2. Vervang hardcoded bedragen door database waarden

### Fase 4: Fallback Mechanisme

Bij het laden of ontbreken van database data worden standaardwaarden gebruikt om de UX niet te verstoren.

---

## Technische Implementatie

### Bestanden die worden aangepast:

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/Index.tsx` | `usePricingConfig` hook + dynamische prijsberekening |
| `src/pages/Terms.tsx` | `usePricingConfig` hook + dynamische kosten |
| `supabase/migrations/` | Nieuwe velden `cancellation_fee`, `no_show_fee` |

### Nieuwe Constanten:

```typescript
// Gemiddelde afstanden voor prijsberekening
const AVERAGE_AIRPORT_DISTANCE_KM = 50; // Gent → Brussels Airport
```

---

## Visuele Impact

**Voor (hardcoded):**
```
Luchthaven Transfers - Vanaf €65
Privé Chauffeur - Vanaf €35/uur
Horeca & Events - Vanaf €45/uur
```

**Na (dynamisch uit database):**
```
Luchthaven Transfers - Vanaf €60  (5 + 50×1 + 5)
Privé Chauffeur - Vanaf €150/uur
Horeca & Events - Vanaf €150/uur
```

---

## Voordelen

| Aspect | Verbetering |
|--------|-------------|
| Consistentie | Alle prijzen komen uit één bron |
| Beheer | Admin wijzigt prijs → website toont direct nieuwe prijs |
| Transparantie | Klanten zien altijd actuele tarieven |
| Fouten | Geen discrepantie meer tussen getoonde en werkelijke prijzen |

