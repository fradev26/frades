

## Fix: Shifts die middernacht overschrijden samenvoegen

### Probleem
`detectShifts()` itereert per dag (regel 60-84), dus een shift van bijv. 20:00–04:00 wordt geteld als **twee** shifts: één op dag X (20:00–24:00) en één op dag X+1 (00:00–04:00). Er is geen echte onderbreking, maar de 0u-grens splits ze kunstmatig.

### Oplossing

**`src/lib/shiftDetection.ts`** — na de per-dag detectie, een merge-stap toevoegen:

1. Sorteer shifts op absolute weekpositie
2. Als een shift eindigt op uur 24 en de volgende shift op de volgende dag begint op uur 0 → merge tot één shift
3. De gemerkte shift krijgt:
   - `dayOfWeek` van de eerste dag
   - `startHour` van de eerste shift
   - `endHour` van de tweede shift (op de volgende dag)
   - `duration` = som van beide
4. Ook wrap-around Zo→Ma ondersteunen

Concreet wordt na regel 84 een `mergeConsecutiveShifts()` functie aangeroepen die opeenvolgende shifts samenvoegt. De `Shift` interface krijgt optioneel een `endDayOfWeek` veld zodat cross-day shifts correct worden weergegeven.

### Impact
- Shift-telling klopt (3 i.p.v. 5 voor Avry's schema)
- Rustperiodes worden ook correct berekend (geen 0u rust meer tussen gemerkte delen)
- Waarschuwingen voor lange shifts kloppen (de gemerkte duur wordt gebruikt)
- Tooltips tonen de volledige cross-day shift

### Bestanden
- `src/lib/shiftDetection.ts` — merge-logica toevoegen + `Shift` interface uitbreiden met optioneel `endDayOfWeek`

