
# Daginkomsten Invoer Wijzigen - Gewerkte Uren + Omzet/uur

## Wat verandert er?

De chauffeur hoeft voortaan alleen twee dingen in te vullen bij de daginkomsten:
1. **Gewerkte uren** (nieuw veld)
2. **Omzet** (bestaand veld)

De **omzet per uur** wordt automatisch berekend en getoond. De screenshot-upload blijft optioneel beschikbaar.

## Stappen

### 1. Database aanpassing
Een nieuwe kolom `hours_worked` (numeric, nullable, default null) toevoegen aan de `driver_daily_receipts` tabel. Dit slaat het aantal gewerkte uren op.

### 2. Component aanpassen (`DailyReceiptUpload.tsx`)
- Nieuw invoerveld toevoegen voor **"Gewerkte uren"** met een klok-icoon
- Onder de twee invoervelden een berekend veld tonen: **"Omzet per uur"** = omzet / gewerkte uren
- Dit berekende veld is alleen-lezen en update live bij het invullen
- Screenshot-upload blijft behouden (optioneel)

### 3. Hook aanpassen (`useDriverDailyReceipt.ts`)
- Het `hours_worked` veld meenemen in de upsert-mutatie zodat het wordt opgeslagen in de database

### Visueel resultaat

```text
+-----------------------------------+
| Dagontvangsten            [check] |
+-----------------------------------+
| Gewerkte uren                     |
| [klok-icoon]  [ 8,5 ]            |
|                                   |
| Omzet van vandaag                 |
| [euro-icoon]  [ 425,00 ]         |
|                                   |
| Omzet per uur: EUR 50,00/uur      |
|                                   |
| Screenshot (optioneel)            |
| [ drag & drop zone ]             |
|                                   |
| [ Opslaan ]                       |
+-----------------------------------+
```

## Technische details

- **Migratie SQL**: `ALTER TABLE driver_daily_receipts ADD COLUMN hours_worked numeric DEFAULT NULL;`
- **Bestanden**:
  - `src/components/driver/DailyReceiptUpload.tsx` - UI met nieuw uren-veld en berekende omzet/uur
  - `src/hooks/useDriverDailyReceipt.ts` - `hours_worked` toevoegen aan interface en upsert-logica
