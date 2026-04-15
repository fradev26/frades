

## Frades omzet per chauffeur & consistente naamgeving

### Probleem

1. **Frades ritten toewijzing**: In `useDriverLeaderboard.ts` en `useDriverEarnings.ts` worden ritten zonder `driver_id` via een `vehicle_id`-fallback aan een chauffeur toegewezen. Dit kan fout gaan als een voertuig door verschillende chauffeurs wordt gebruikt — de rit wordt dan aan de verkeerde chauffeur geteld.

2. **Inconsistente naamgeving**: De twee inkomstenbronnen worden door de code heen wisselend benoemd als "Platform"/"platformRevenue", "UBER"/"Uber", "Frades"/"frades". Dit moet overal consistent "Frades" en "Uber" zijn.

### Aanpak

**Stap 1: Vehicle fallback verwijderen uit leaderboard**

In `useDriverLeaderboard.ts`:
- Verwijder de `vehicleToDriver` map en de fallback-logica
- Attributeer ritten **uitsluitend** op basis van `ride.driver_id`
- Ritten zonder `driver_id` worden niet meegeteld in individuele chauffeur-stats

**Stap 2: Vehicle fallback verwijderen uit driver earnings**

In `useDriverEarnings.ts`:
- Verwijder de tweede query (vehicle_id fallback met `driver_id IS NULL`)
- Haal alleen ritten op waar `driver_id` gelijk is aan de ingelogde chauffeur
- Hetzelfde voor `useWeekComparison`

**Stap 3: Naamgeving standaardiseren**

Alle UI-labels en variabelenamen consistent maken:
- `platformRevenue` → `fradesRevenue` (in `useDriverEarnings.ts` interface + EarningsTab)
- "UBER" → "Uber" in alle labels (RevenueDiary, RevenueSourceChart, KPIDashboard, DailyReceiptsDiary header)
- "Platform" verwijzingen in de driver UI → "Frades"

### Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/hooks/useDriverLeaderboard.ts` | Verwijder vehicleToDriver fallback |
| `src/hooks/useDriverEarnings.ts` | Verwijder vehicle_id fallback queries, hernoem `platformRevenue` → `fradesRevenue` |
| `src/hooks/useCompanyRevenue.ts` | Controleer; hier is geen fallback, maar hernoem variabelen consistent |
| `src/components/driver/tabs/EarningsTab.tsx` | Gebruik `fradesRevenue` i.p.v. `platformRevenue` |
| `src/components/admin/RevenueDiary.tsx` | "UBER" → "Uber" in labels |
| `src/components/admin/charts/RevenueSourceChart.tsx` | "UBER" → "Uber" |
| `src/components/admin/charts/RevenueDistributionChart.tsx` | Controleer naamgeving |
| `src/components/admin/DailyReceiptsDiary.tsx` | "UBER" → "Uber" in header |
| `src/hooks/useExtendedStats.ts` | Commentaar "UBER" → "Uber" |

