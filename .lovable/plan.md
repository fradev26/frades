
## Dashboard Herstructurering — Visuele Hierarchie

### Wat verandert er?
Het dashboard wordt opgedeeld in 5 duidelijke secties met headers, in volgorde van operationele prioriteit. Bestaande componenten worden hergeordend, de StatsCard krijgt trend-pijltjes en kleurstatus, en lege widgets worden automatisch verborgen.

### Nieuwe layout (van boven naar beneden)

**Sectie 1 — "Vandaag / Live Status"** (hoogste prioriteit)
- 5 KPI-kaarten op een rij: Ritten vandaag | Omzet vandaag | Chauffeurs online | Bezettingsgraad | Actieve ritten
- Elke kaart toont trend t.o.v. gisteren/vorige periode (pijltje omhoog/omlaag + percentage)
- Kleurstatus: groen (gezond), oranje (aandacht), rood (probleem) op de icoon-achtergrond

**Sectie 2 — "Omzet & Groei"**
- 3-koloms grid: Omzetverdeling donut (Frades vs UBER + totaal) | Omzet trend 30 dagen | Omzet vergelijking (bar chart)

**Sectie 3 — "Operaties & Vloot"**
- 4-koloms grid (2x2 op mobiel): Chauffeur beschikbaarheid | Chauffeur leaderboard | Ritten volume | Ritten status

**Sectie 4 — "Klanten & Kwaliteit"**
- 3-koloms grid: Klant groei | Rating verdeling | Annuleringsratio

**Sectie 5 — "Financieel & Admin"** (laagste prioriteit)
- 2-koloms grid: Factuur status | Wallet verdeling
- Widgets worden verborgen als er geen data is

### Technische wijzigingen

**1. `StatsCard.tsx` uitbreiden**
- Nieuw prop: `statusColor?: "green" | "orange" | "red"` — kleurt de icoon-achtergrond
- Bestaande `change` en `changeType` props worden actief gebruikt voor trend-pijltjes
- Trend-pijltje toont bv. "&#8593; +12%" in groen of "&#8595; -5%" in rood

**2. `KPIDashboard.tsx` volledig herstructureren**
- Secties krijgen headers met titel (bv. "Vandaag / Live Status", "Omzet & Groei")
- Berekening van trend-percentages:
  - Omzet vandaag vs gisteren
  - Ritten vandaag vs vorige dag (beschikbaar via `completedRidesToday`)
  - Chauffeurs online vs totaal
- Lege widgets: conditie `if (hasData)` wrapper rond elke widget in sectie 5
- Grid layouts per sectie aangepast aan het juiste aantal kolommen

**3. Nieuwe sectie-header component (inline)**
- Simpele `<div>` met titel en optioneel subtitel
- Visuele scheiding via `border-b` of extra spacing

### Bestanden die worden gewijzigd
- `src/components/admin/StatsCard.tsx` — statusColor prop + trend-pijltje styling
- `src/components/admin/KPIDashboard.tsx` — volledige herstructurering layout + sectie-headers + trend berekeningen + lege-widget-hiding

### Wat blijft ongewijzigd
- Alle chart componenten (RevenueBarChart, OccupancyGauge, etc.) — geen wijzigingen nodig
- Data hooks (useAdminStats, useExtendedStats) — alle benodigde data is al beschikbaar
- Geen database wijzigingen nodig
