

## Leaderboard synchroniseren met tabblad + full-view met filters

### Overzicht

Twee wijzigingen: (1) het leaderboard op de Omzet-tab synchroniseert automatisch met het geselecteerde tabblad (today/week/month), en (2) klikken op het leaderboard opent een full-screen dialog waar men kan filteren op periode en datum.

### Wijzigingen

**1. `useDriverLeaderboard.ts` — "today" period toevoegen**

- `Period` type uitbreiden met `"today"`
- Bij `today`: `periodStart = startOfDay(now)` gebruiken zodat alleen data van vandaag wordt opgehaald

**2. `EarningsTab.tsx` — periode-mapping aanpassen + klikbaar leaderboard**

- `periodToLeaderboard` mapping wijzigen naar directe mapping: `today→"today"`, `week→"week"`, `month→"month"`
- Leaderboard Card wordt klikbaar (cursor-pointer) en opent een Dialog/Sheet
- State toevoegen: `leaderboardOpen`

**3. Nieuw component: `src/components/driver/DriverLeaderboardSheet.tsx`**

Full-screen Sheet/Dialog met:
- Period selector (Vandaag, Deze week, Deze maand, Vorige maand, Alle tijd)
- Optioneel: custom datumbereik via twee date inputs (van/tot)
- Volledige leaderboard lijst met rank, avatar, status-dot, naam, omzet (Frades + Uber split), ritten, uren, €/uur
- Huidige chauffeur gemarkeerd (highlight + "(You)")
- Sort dropdown (Omzet, Ritten, Rating)

**4. `useDriverLeaderboard.ts` — custom datumbereik ondersteuning**

- Optionele `customStart` en `customEnd` parameters toevoegen
- Wanneer `period === "custom"` en start/end meegegeven: filter op die range
- Period type uitbreiden met `"custom"`

**5. Localisatie (nl/en/fr/de `driver.json`)**

Nieuwe keys:
- `earnings.leaderboardTitle`: "Leaderboard"
- `earnings.filterByPeriod`: "Filter op periode"
- `earnings.customRange`: "Aangepaste periode"
- `earnings.allTime`: "Alle tijd"
- `earnings.lastMonth`: "Vorige maand"

### Technische details

- Sheet component (niet Dialog) voor mobile-vriendelijke full-height weergave
- Het leaderboard in de Sheet hergebruikt dezelfde `useDriverLeaderboard` hook met eigen state
- Custom datumbereik: twee `<input type="date">` velden die `customStart`/`customEnd` doorgeven aan de hook

