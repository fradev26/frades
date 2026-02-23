

# UBER Dagontvangsten: 4u-4u cyclus + chauffeurlimiet

## Wat er verandert

### 1. Dagcyclus van 4:00 tot 4:00 (Brussel)
De UBER-werkdag loopt van 04:00 tot 04:00 de volgende ochtend. Dit betekent:
- Om 02:00 op 5 maart vullen chauffeurs nog de dag van **4 maart** in
- Om 05:00 op 5 maart vullen chauffeurs de dag van **5 maart** in
- De "huidige receiptdag" wordt bepaald door de huidige tijd in Brussels timezone minus 4 uur

### 2. Alle bestaande data wissen
De 18 bestaande records in `driver_daily_receipts` worden verwijderd zodat alles opnieuw kan worden ingevuld.

### 3. Chauffeurlimiet per dag
- **Tot 1 april 2025**: maximaal 2 chauffeurs kunnen per dag indienen
- **Vanaf 1 april 2025**: maximaal 3 chauffeurs per dag
- De limiet wordt gecontroleerd bij het indienen: als het maximum bereikt is, wordt de submit-knop uitgeschakeld en een melding getoond

## Technische details

### Helper functie: huidige receiptdag berekenen
Een gedeelde utility wordt aangemaakt die de "receipt date" berekent op basis van Brussels tijd:

```typescript
// Als het voor 04:00 Brussel is, dan is de receiptdag = gisteren
function getReceiptDate(): Date {
  const now = new Date();
  const brusselsTime = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Brussels" }));
  if (brusselsTime.getHours() < 4) {
    brusselsTime.setDate(brusselsTime.getDate() - 1);
  }
  // return date-only (midnight)
  return new Date(brusselsTime.getFullYear(), brusselsTime.getMonth(), brusselsTime.getDate());
}
```

### Bestanden die gewijzigd worden

1. **`src/hooks/useDriverDailyReceipt.ts`**
   - `useDriverDailyReceipt`: gebruikt `getReceiptDate()` i.p.v. `new Date()` voor de dagbepaling
   - Nieuwe hook `useReceiptDaySubmissionCount(date)`: telt hoeveel chauffeurs al hebben ingediend voor een bepaalde dag
   - Nieuwe hook `useCanSubmitReceipt(date)`: controleert of het maximum nog niet bereikt is (2 voor <1 april, 3 voor >=1 april)

2. **`src/components/driver/DailyReceiptUpload.tsx`**
   - Gebruikt `getReceiptDate()` i.p.v. `new Date()` voor "today"
   - Toont de correcte datum (kan gisteren zijn als het voor 04:00 is)
   - Controleert de chauffeurlimiet via `useCanSubmitReceipt` en schakelt het formulier uit als het max bereikt is
   - Toont een melding "Maximum aantal chauffeurs bereikt voor deze dag" als limiet vol is

3. **`src/components/admin/DailyReceiptsDiary.tsx`**
   - De weergave "X/Y chauffeurs" gebruikt de dynamische limiet (2 of 3) i.p.v. het totaal aantal chauffeurs

4. **`src/hooks/useDailyReceipts.ts`**
   - `useTotalDrivers` wordt vervangen/aangevuld met een functie die de max per dag retourneert op basis van de datum

### Data wissen
Via een SQL delete-operatie worden alle 18 bestaande records uit `driver_daily_receipts` verwijderd.

### Chauffeurlimiet logica
```typescript
function getMaxDriversForDate(date: Date | string): number {
  const d = typeof date === 'string' ? new Date(date) : date;
  // Voor 1 april 2025: max 2, vanaf 1 april: max 3
  const cutoff = new Date(2025, 3, 1); // April = maand 3 (0-indexed)
  return d < cutoff ? 2 : 3;
}
```

De limiet wordt client-side gecontroleerd door het aantal bestaande receipts voor die dag op te vragen en te vergelijken met het maximum.

