

## Weekperiode aanpassen: maandag 12:00 tot maandag 11:50

### Probleem

Alle "week" periodes gebruiken `startOfWeek(now, { weekStartsOn: 1 })` wat maandag 00:00 tot zondag 23:59 geeft. De gewenste werkweek loopt van **maandag 12:00 tot volgende maandag 11:50**.

### Aanpak

Een gedeelde helper-functie maken die de juiste weekgrenzen berekent, en deze gebruiken in alle relevante hooks.

**Nieuwe helper in `src/lib/utils.ts`:**

```typescript
export function getBusinessWeekRange(now = new Date()) {
  // Vind de meest recente maandag 12:00
  const day = now.getDay(); // 0=zo, 1=ma
  const diff = (day === 0 ? 6 : day - 1); // dagen sinds maandag
  const monday = new Date(now);
  monday.setDate(now.getDate() - diff);
  monday.setHours(12, 0, 0, 0);

  // Als we nog vóór maandag 12:00 zitten, ga een week terug
  if (now < monday) {
    monday.setDate(monday.getDate() - 7);
  }

  const nextMonday = new Date(monday);
  nextMonday.setDate(monday.getDate() + 7);
  nextMonday.setHours(11, 50, 0, 0);

  return { start: monday, end: nextMonday };
}
```

**Bestanden die aangepast worden (enkel de "week" case):**

1. **`src/hooks/useDriverLeaderboard.ts`** — vervang `startOfWeek` door `getBusinessWeekRange` voor `period === "week"`
2. **`src/hooks/useDriverEarnings.ts`** — idem voor de week-earnings
3. **`src/hooks/useCompanyRevenue.ts`** — idem voor bedrijfsomzet week
4. **`src/hooks/useAdminStats.ts`** — idem voor admin dashboard weekstats

In elk bestand wordt de `week` case gewijzigd van:
```typescript
start = startOfWeek(now, { weekStartsOn: 1 });
```
naar:
```typescript
const range = getBusinessWeekRange(now);
start = range.start;
end = range.end;
```

### Bestanden

- **Wijzigen**: `src/lib/utils.ts` (helper toevoegen)
- **Wijzigen**: `src/hooks/useDriverLeaderboard.ts`
- **Wijzigen**: `src/hooks/useDriverEarnings.ts`
- **Wijzigen**: `src/hooks/useCompanyRevenue.ts`
- **Wijzigen**: `src/hooks/useAdminStats.ts`

