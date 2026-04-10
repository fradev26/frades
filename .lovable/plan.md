

## Sneltoetsknoppen voor korting op ritprijs

### Overzicht

Onder het bewerkbare prijsveld in de `RideCompletionSheet` komen 5 kortingsknoppen (-5%, -10%, -15%, -20%, -25%). Elke knop berekent de korting op basis van de **originele ritprijs** (niet de huidige waarde), zodat kortingen nooit gestapeld worden.

### Wijzigingen

**`src/components/driver/RideCompletionSheet.tsx`**

- Bewaar de originele prijs in een `useRef` of afgeleide variabele (`ride.price`) als `basePrice`
- Voeg onder het prijsveld een rij van 5 knoppen toe: `-5%`, `-10%`, `-15%`, `-20%`, `-25%`
- Track welke korting actief is via state `activeDiscount: number | null`
- Bij klik: `setFinalPrice((basePrice * (1 - discount/100)).toFixed(2))` en markeer de actieve knop
- Bij opnieuw klikken op dezelfde knop: reset naar originele prijs
- Bij handmatige prijswijziging in het invoerveld: deactiveer de actieve knop (set `activeDiscount` naar `null`)
- Visueel: compact horizontale rij, kleine pills/badges, actieve knop gemarkeerd met primary kleur

### Technische details

- `basePrice` = `ride?.price ?? 0` — wordt eenmalig bepaald bij openen van de sheet
- Korting is altijd: `basePrice * (1 - percentage / 100)`
- Knoppen zijn kleine `Button variant="outline"` met `size="sm"` in een `flex gap-2` container

