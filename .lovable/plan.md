## Plan

Ik pas de “Vandaag”-filter van de driver leaderboard aan zodat Uber-ontvangsten maar één operationele dag meetellen in plaats van twee kalenderdatums.

### Wat er fout loopt
- `rides.completed_at` wordt correct gefilterd tussen start en einde van de operationele dag.
- `driver_daily_receipts.date` is een DATE-veld per operationele dag.
- De huidige code zet zowel `periodStart` als `periodEnd` om naar een operationele datumstring en gebruikt `gte` + `lte`.
- Voor “Vandaag” levert dat soms twee datums op, omdat het einde van de operationele dag vlak voor 04:00 op de volgende kalenderdag ligt.

### Wijziging
- In `src/hooks/useDriverLeaderboard.ts` maak ik aparte receipt-datumgrenzen.
- Voor `today` wordt `driver_daily_receipts.date` exact gefilterd op `getOperationalDateString(periodStart)`.
- Voor week/maand/custom blijft een inclusieve datumrange behouden, maar gebaseerd op de juiste operationele start- en einddag.

### Verwacht resultaat
- “Vandaag” toont alleen de omzet/ritten van de huidige operationele dag.
- De laatste twee dagen worden niet meer samengeteld.
- De bestaande intervallen blijven verder hetzelfde.