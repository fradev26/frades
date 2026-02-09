

## Omzetverdeling Taartdiagram op KPI Dashboard

### Wat wordt er gebouwd?
Een nieuw taartdiagram ("Omzetverdeling") op het KPI dashboard dat drie omzetcategorieen toont:
- **Frades Omzet**: omzet uit voltooide ritten (bestaande data uit `rides` tabel)
- **UBER Omzet**: omzet uit dagontvangsten (bestaande data uit `driver_daily_receipts` tabel)
- **Totale Omzet**: de som van beide (weergegeven als centrale label in het donut-diagram)

### Visuele presentatie
- Donut/taartdiagram met twee segmenten (Frades + UBER) in contrasterende kleuren
- Centraal label met het totaalbedrag
- Legenda met bedragen per categorie
- Geplaatst in Row 1 naast de bestaande omzetgrafieken

### Technische aanpak

1. **Hook uitbreiden (`useAdminStats.ts` of `useExtendedStats.ts`)**
   - Query toevoegen voor de som van `driver_daily_receipts.amount` voor de huidige maand
   - Dit wordt de "UBER Omzet"
   - De bestaande `revenueThisMonth` wordt de "Frades Omzet"

2. **Nieuw chart component (`RevenueDistributionChart.tsx`)**
   - Recharts `PieChart` met twee segmenten
   - Frades in een groene tint, UBER in een blauwe/oranje tint
   - Centraal totaalbedrag
   - Tooltip met bedragen in EUR-formaat

3. **KPIDashboard.tsx aanpassen**
   - Nieuwe chart toevoegen in de financiele rij (Row 1)
   - Grid aanpassen naar 3 kolommen om het nieuwe diagram op te nemen

4. **KPI kaarten bovenaan aanpassen**
   - "Omzet Deze Maand" hernoemen of splitsen in drie kaarten:
     - Totale Omzet
     - Frades Omzet  
     - UBER Omzet

### Bestanden die worden gewijzigd
- `src/hooks/useExtendedStats.ts` - UBER omzet query toevoegen
- `src/components/admin/charts/RevenueDistributionChart.tsx` - nieuw donut chart component
- `src/components/admin/charts/index.ts` - export toevoegen
- `src/components/admin/KPIDashboard.tsx` - chart en KPI kaarten integreren

