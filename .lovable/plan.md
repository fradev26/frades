## Doel

Alle omzet-/statistiek-berekeningen (vandaag, deze week, deze maand) moeten exact overeenkomen met Uber-rapportages: Europe/Brussels timezone, dag loopt 04:00 → 03:59:59 volgende dag.

> Belangrijk: dit vervangt de huidige `getBusinessWeekRange` (maandag 12:00 → maandag 11:50) die nu in projectgeheugen staat als business-week definitie. Ik werk de memory nadien bij. Als de oude 12:00-definitie ergens toch behouden moet blijven (bv. driver shift weekoverzicht), zeg dat dan vóór goedkeuring.

## Aanpak

### 1. Dependency toevoegen
- `date-fns-tz` installeren (DST-veilig, lichter dan luxon, blijft in lijn met bestaande `date-fns`).

### 2. Nieuwe helpers in `src/lib/operationalTime.ts`
```text
TZ = "Europe/Brussels"
SHIFT_HOUR = 4

getOperationalDayStart(now)     -> Brussels datum, 04:00. Als nu < 04:00 → vorige dag 04:00
getOperationalDayEnd(now)       -> start + 24u - 1ms
getOperationalWeekStart(now)    -> ISO maandag 04:00 (verschuift terug als nu < maandag 04:00)
getOperationalWeekEnd(now)      -> volgende maandag 04:00 - 1ms
getOperationalMonthStart(now)   -> 1e van maand 04:00 (Brussels). Als datum=1 én tijd<04:00 → vorige maand
getOperationalMonthEnd(now)     -> 1e volgende maand 04:00 - 1ms
getOperationalDateString(now)   -> "yyyy-MM-dd" Brussels van de operationele dag (voor `driver_daily_receipts.date`)
```
Implementatie via `fromZonedTime` / `toZonedTime` uit `date-fns-tz` zodat DST-overgangen correct zijn.

### 3. Vervangingen in bestaande hooks/components

| Bestand | Wijziging |
|---|---|
| `src/lib/utils.ts` | `getBusinessWeekRange` markeren als deprecated wrapper of verwijderen (zie waarschuwing boven) |
| `src/lib/receiptUtils.ts` | `getReceiptDate` → herschrijven via nieuwe helpers (zelfde 04:00-logica, nu DST-correct) |
| `src/hooks/useDriverEarnings.ts` | `getPeriodDates` (today/week/month) gebruikt nieuwe helpers; week-buckets in `useWeekComparison` op operationele week |
| `src/hooks/useCompanyRevenue.ts` | today/week/month → operationele helpers; `driver_daily_receipts.date` filter via `getOperationalDateString` op start/end |
| `src/hooks/useAdminStats.ts` | `todayStart`, `yesterdayStart`, week, monthStart, lastMonth → operationele helpers |
| `src/hooks/useExtendedStats.ts` | monthStart, lastMonthStart, weekStart (7d), receipt date-range → operationele helpers |
| `src/hooks/useRevenueTrend.ts` | dag-buckets via operationele dag |
| `src/hooks/useDriverLeaderboard.ts` | today/week/month → operationele helpers |
| `src/hooks/useRevenueDiary.ts` | dag-grouping op operationele dag (key = `getOperationalDateString(pickup_time)`) zodat ritten van bv. 02:30 onder vorige dag vallen |
| `src/hooks/useDailyReceipts.ts` + `src/components/admin/DailyReceiptsDiary.tsx` | maand-range via operationele helpers |
| `src/components/admin/BusinessRevenueBreakdown.tsx` | maand-range via operationele helpers |

### 4. Database queries
- `rides`: filter op `pickup_time` (timestamptz) met de Brussels-correct geconverteerde UTC-bounds (helpers retourneren UTC `Date` → `.toISOString()` werkt direct). Geen DB-migratie nodig.
- `driver_daily_receipts.date` (DATE-kolom): filteren met `getOperationalDateString(start)` t/m `getOperationalDateString(end-1ms)` zodat receipts (die al de 04:00-cyclus volgen) consistent matchen.

### 5. Edge functions
- Geen aanpassing aan bestaande edge functions in scope; deze taak gaat over weergave/aggregatie. Indien gewenst kan ik later `supabase/functions/business-ai-chat` ook laten meedraaien op dezelfde helpers.

### 6. Memory update
- `mem://policy/business-week-definition` aanpassen naar nieuwe definitie (Maandag 04:00 Brussels → Maandag 04:00 Brussels).
- Core regel in index updaten: `getBusinessWeekRange` → `getOperationalWeekStart/End`.

## Verificatie
- Quick check via `supabase--read_query`: vergelijk `SUM(price)` voor "vandaag" oude vs nieuwe range om verschuiving aan te tonen.
- Handmatig: rit met `pickup_time` 02:30 lokaal moet onder de vorige operationele dag vallen.
- DST: helpers testen rond 30 maart en 26 oktober (lengte van die operationele dag = 23u of 25u).

## Deliverable
Eén nieuwe helper-module, alle revenue/stat hooks gemigreerd, oude `getBusinessWeekRange` vervangen, memory bijgewerkt.