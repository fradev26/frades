# "Alle ritten" optie in periodefilter (admin Ritten)

Voeg een extra optie **"Alle ritten"** toe aan de periode-dropdown op `/admin/ritten` (`src/components/admin/RidesTable.tsx`) zodat de gebruiker het periode-filter volledig kan uitzetten.

## Wijzigingen in `src/components/admin/RidesTable.tsx`
- Nieuwe `SelectItem` met value `"all"` en label "Alle ritten" bovenaan de lijst (boven "Vandaag").
- `handlePeriodChange` uitbreiden met case `"all"`: verwijdert `startDate` en `endDate` uit de filters (waarden op `undefined`) zodat `useRidesAdmin` geen datumbegrenzing meer meestuurt.
- Default (`useState`) blijft `"this_month"` om huidig gedrag ongewijzigd te houden bij eerste bezoek.

Geen andere bestanden of business logic wijzigingen; totale omzet / gem. prijs KPI's berekenen automatisch over de volledige geretourneerde set.
