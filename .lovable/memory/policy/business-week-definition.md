---
name: Operational Day & Week Definition
description: All revenue/stats use Brussels 04:00→04:00 operational shift (Uber-style), aligned with daily receipts
type: feature
---
All revenue, stats and receipt aggregations use the **operational day** (Uber-style):

- Timezone: **Europe/Brussels** (DST-correct via `date-fns-tz`).
- Day: 04:00 → 03:59:59.999 next day. Anything before 04:00 belongs to the previous day.
- Week: Monday 04:00 Brussels → next Monday 04:00 - 1ms (ISO week).
- Month: 1st of month 04:00 Brussels → 1st of next month 04:00 - 1ms.

Helpers live in `src/lib/operationalTime.ts`:
`getOperationalDayStart/End`, `getOperationalWeekStart/End/Range`, `getOperationalMonthStart/End`, `getPreviousOperationalDay/Week/MonthStart`, `getOperationalDateString` (yyyy-MM-dd Brussels for the `driver_daily_receipts.date` DATE column).

**How to apply:**
- NEVER use `startOfDay`/`startOfMonth`/`endOfDay`/`endOfMonth`/`eachDayOfInterval` from `date-fns` for revenue or stats — they use the local browser timezone and pure calendar days, breaking Uber alignment.
- For `rides` filters use `*.toISOString()` on the helper output (timestamptz).
- For `driver_daily_receipts.date` filters use `getOperationalDateString(start/end)`.
- `getBusinessWeekRange` in `src/lib/utils.ts` is now a deprecated alias that delegates to `getOperationalWeekRange`. Prefer the operational helper directly in new code.
