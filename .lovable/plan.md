

## Plan: "Alle chauffeurs" modus — paarse kleur + bewerkbaar

### Wat verandert

De "Alle chauffeurs" modus wordt van read-only naar interactief. Wanneer geselecteerd:
- Cellen tonen **paars** wanneer **alle** chauffeurs beschikbaar zijn op dat tijdvak
- Lichtpaars/gestreept voor tijdvakken waar slechts **sommige** chauffeurs beschikbaar zijn
- Leeg (muted) waar **geen** chauffeur beschikbaar is
- Klikken/slepen in deze modus **zet alle chauffeurs tegelijk aan of uit** voor dat tijdvak

### Technische wijzigingen

**`src/components/admin/VehicleAvailabilityGrid.tsx`**:

1. **`isAllDriversView` niet langer read-only** — verwijder alle `if (isAllDriversView) return` guards uit `handleMouseDown`, `handleDoubleClick`, `setFullDay`

2. **Nieuwe interactie-logica voor "alle chauffeurs"**:
   - Bij mousedown/drag: toggle het vakje voor **elke** chauffeur tegelijk
   - Bij setFullDay: zet de hele dag aan/uit voor alle chauffeurs

3. **`getCellStyle` aanpassen**:
   - Als `isAllDriversView` en **alle** chauffeurs beschikbaar → solid paars (`bg-purple-500`)
   - Als `isAllDriversView` en **sommige** chauffeurs → lichtpaars (`bg-purple-300/50`) 
   - Als `isAllDriversView` en **geen** → standaard muted
   - Bestaande logica voor individuele chauffeur-weergave blijft ongewijzigd

4. **Legend updaten**: Toon paars = alle chauffeurs, lichtpaars = gedeeltelijk

5. **Badge updaten**: Van "Alleen-lezen weergave" naar "Klik = alle chauffeurs tegelijk"

6. **Cursor**: Van `cursor-default` naar `cursor-pointer` in alle-chauffeurs modus

