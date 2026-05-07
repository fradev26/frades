## Doel
Wanneer in de chauffeur-app de "Quick Pickup" knop **niet** is geactiveerd, moet de chauffeur altijd een klantnaam (en telefoon) kunnen invullen — ook zonder eerst de uitgebreide modus te openen. Zo kunnen we beter bijhouden welke klanten regelmatig Frades-ritten boeken.

## Huidige situatie
In `src/components/driver/QuickBookRideSheet.tsx` worden de klantnaam- en telefoonvelden alleen getoond als zowel `!quickPickup` als `extendedMode` waar zijn. Daardoor moet de chauffeur eerst een uitklapper openen voordat hij een naam kan invullen — wat in de praktijk vaak overgeslagen wordt.

## Wijziging
Eén conditie aanpassen in `QuickBookRideSheet.tsx`:

- Klant-info blok (naam + telefoon) tonen zodra Quick Pickup uit staat, ongeacht `extendedMode`.
- Bij activeren van Quick Pickup blijft het blok verborgen (huidige gedrag behouden) en worden naam/telefoon nog steeds geleegd.
- Geen wijziging aan submit-logica: lege naam blijft toegestaan, ingevulde naam wordt zoals nu meegegeven aan de `create-direct-ride` edge function via `customerName`.

## Technische details
Vervang in `src/components/driver/QuickBookRideSheet.tsx` (rond regel 394–395) de conditie:

```tsx
{!quickPickup && extendedMode && (
```
door:
```tsx
{!quickPickup && (
```

Geen andere bestanden, geen DB-migraties of edge function wijzigingen nodig — `customerName` wordt al opgeslagen op de `rides` tabel.
