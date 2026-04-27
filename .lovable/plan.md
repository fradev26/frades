## Dagontvangsten — datum vrij kiezen

### Probleem
`DailyReceiptUpload` is hard gekoppeld aan `getReceiptDate()` (de huidige UBER-cyclusdag). Chauffeurs kunnen niet eenvoudig omzet voor een gemiste of eerdere dag invullen of corrigeren.

### Aanpak
De component krijgt een prominente datumkiezer bovenaan zodat chauffeurs vrij naar een andere dag kunnen schakelen. Alle bestaande logica (limietcheck, edit-window, bestaande receipt ophalen, opslaan) volgt automatisch de gekozen datum, omdat de hooks `useDriverDailyReceipt`, `useCanSubmitReceipt` en `useUpsertDailyReceipt` al een `Date`-parameter accepteren.

### Wijzigingen

**1. `src/components/driver/DailyReceiptUpload.tsx`**
- Vervang `const receiptDay = getReceiptDate()` door een lokale `useState<Date>` met initial value `getReceiptDate()`.
- Voeg bovenaan de card een datum-rij toe met:
  - Snelknoppen `Vandaag` en `Gisteren` (vergelijkt tegen `getReceiptDate()` en de dag ervoor) met actieve styling.
  - `Popover` + shadcn `Calendar` (mode `single`, locale `nl`, `pointer-events-auto`) voor het vrij kiezen van een willekeurige dag in het verleden (max = vandaag in Brussel).
  - Knoppen `←` / `→` om snel één dag terug/vooruit te springen (vooruit gedisabled als datum = vandaag).
- Wanneer de datum verandert: reset `amount`, `hours`, `minutes`, `rideCount`, `isEditing` zodat het formulier opnieuw geladen wordt en de prefill-`useEffect` de juiste waarden voor die dag vult als er al een receipt bestaat.
- Vervang het label `Omzet van vandaag` → `Omzet voor deze dag`.
- De header toont voortaan altijd de geselecteerde datum in plaats van een vaste "vandaag" formulering.
- Het edit-window van 5 minuten en de "Maximum bereikt" melding blijven werken — ze gebruiken automatisch de gekozen datum via dezelfde hooks.

**2. Geen wijzigingen aan**
- `useDriverDailyReceipt`, `useCanSubmitReceipt`, `useUpsertDailyReceipt` (accepteren al een Date).
- `getMaxDriversForDate` (gebruikt al de doel-datum).
- `EarningsTab` — blijft de component zonder extra props gebruiken.
- DB-schema, RLS-policies of edge functions.

### Resultaat
Chauffeurs kunnen via één compacte rij snel kiezen: vandaag, gisteren, ←/→ pijltjes, of vrij in de kalender. Voor elke geselecteerde dag wordt automatisch de bestaande inzending getoond (read-only of bewerkbaar binnen 5 min) of een leeg formulier — zodat omzet ook achteraf nog ingediend kan worden voor een dag waar de chauffeur het was vergeten, mits het maximum aantal indieners voor die dag nog niet bereikt is.