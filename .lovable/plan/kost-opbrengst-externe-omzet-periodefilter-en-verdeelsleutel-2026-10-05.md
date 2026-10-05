# Kost / Opbrengst: externe omzet, periodefilter en verdeelsleutel

## Wat er al staat (vorige stap, al gebouwd)
Bij je vorige vraag is al een eerste versie gemaakt:
- Knoppen "Maand / Periode / Totaal". Periode is een van/tot-maandkeuze, Totaal loopt vanaf januari 2025.
- Een kaart "Kostenverdeling per periode": per startmaand vink je de chauffeurs aan. Een periode loopt tot de volgende begint.
- Er staan al twee periodes in, als **voorlopige aanname**:
  - vanaf januari 2025: Jasper + Avry (gedeeld door 2), gekozen omdat hun Uber-ontvangsten in augustus 2025 beginnen
  - vanaf april 2026: alle drie (gedeeld door 3)
- Een chauffeur buiten de periode krijgt in die maand geen kost.

Dit plan breidt dat uit en maakt het af.

## 1. Externe omzet per chauffeur per maand
- Nieuwe tabel `monthly_external_revenue`. Velden: month (de 1e van de maand), driver_id, source (Uber, Bolt, Heetch, Privérit of Overige), description, amount (excl. BTW), created_at en created_by. Alleen admins.
- Een kaart "Externe omzet deze maand" onder de kostenkaart. Per chauffeur een blok met lijnen toevoegen, bewerken en verwijderen, plus een subtotaal per chauffeur, het totaal en de knop "Kopieer van vorige maand".
- Externe omzet telt mee in de opbrengst, de KPI's, de grafieken, de ranglijst en het break-even-punt.
- De chauffeurskaart toont de opsplitsing: eigen ritten / Uber-dagontvangsten / externe omzet.
- Dubbeltelling Uber: zie vraag 1. Mijn voorstel is optie A.

## 2. Filteren op periode en totaal
- Snelkeuzes bij "Periode": dit kwartaal, vorig kwartaal, dit jaar en laatste 3/6/12 maanden.
- "Totaal" begint bij de eerste maand met data: de vroegste rit, ontvangst, kost of externe omzet. Nu staat daar een vaste datum.
- De KPI's, de chauffeurskaarten, de staafgrafiek en de ranglijst tonen de som over de periode. Omzet per rit en break-even worden over de periode herberekend. Dat werkt al.
- Een melding toont welke maanden in de periode geen kosten hebben. Dat werkt al.
- De trendgrafiek toont de maanden binnen de gekozen periode. Bij "Maand" blijft de keuze 6/12 maanden staan.
- De kaarten voor kosten en externe omzet krijgen een eigen maandkiezer ("Bewerk maand"), zodat ze ook bij Periode en Totaal bruikbaar zijn.

## 3. Verdeelsleutel kosten
- De tabel `cost_split_periods` uitbreiden met `end_month` (leeg = lopend).
- Een controle in de database weigert overlappende periodes, met de melding "Periode overlapt met …".
- De kaart heet voortaan "Verdeelsleutel kosten". Per periode stel je de startmaand, de eindmaand en de chauffeurs in, en je kan een periode toevoegen, aanpassen of verwijderen.
- Een chauffeur die niet deelneemt: zijn omzet telt mee in de totalen, en zijn kaart toont "geen kostenaandeel" in plaats van een rode kost.
- Een maand zonder verdeelperiode krijgt een waarschuwing en wordt gelijk verdeeld over alle chauffeurs.
- De regel "Kost per chauffeur = totaal / N" toont de juiste N. Bij een periode staat per maand welke deler gebruikt werd. Dat staat er al, en de waarschuwing komt erbij.

## Vragen voor jou
1. **Uber-dubbeltelling**, kies één optie:
   - A (voorstel): de Uber-dagontvangsten vallen weg voor een chauffeur en maand zodra daar externe omzet met bron Uber is ingevuld. Op de kaart staat dan "Uber-dagontvangsten vervangen door handmatige invoer".
   - B: beide blijven tellen, met alleen een waarschuwing.
   - C: de Uber-dagontvangsten tellen nooit meer mee. Uber vul je dan altijd zelf in als externe omzet.
2. **Wie waren de 2 chauffeurs vóór april 2026**, en vanaf welke maand loopt die periode? Nu staat er Jasper + Avry vanaf januari 2025.
3. Is de externe omzet die je invult **excl. BTW**? Dan wordt ze niet omgerekend. Eigen ritten en Uber-dagontvangsten worden nu wel gedeeld door 1,06.

## Technisch
- Migraties: een nieuwe tabel `monthly_external_revenue` (met GRANT en RLS via is_admin(), en een index op month en driver_id). `end_month` toevoegen aan `cost_split_periods`. Een validatietrigger tegen overlap en tegen een eindmaand vóór de startmaand. De unieke index op start_month blijft.
- `src/lib/profitability.ts`: nieuwe types `ProfExternal` en `ProfSplit` met endKey. Het resultaat van `sharingDriverIds` krijgt een vlag "fallback". In `computeMonth` en `computeRange` komen de velden externalRevenue, uberReplaced, hasCostShare en monthsWithoutSplit. De Uber-regel komt uit vraag 1.
- `src/hooks/useProfitability.ts`: haalt ook de externe omzet en end_month op, en zoekt de eerste maand met data voor Totaal. Nieuw: `useMonthlyExternalRevenue`.
- Componenten: een nieuwe `ExternalRevenueCard.tsx`. `CostSplitCard.tsx` wordt herschreven tot verdeelsleutel met een eindmaand. `AdminProfitability.tsx` krijgt de snelkeuzes, de maandkiezer voor bewerken, de opsplitsing op de kaart, "geen kostenaandeel" en de waarschuwingen.
- Tests: externe omzet, optellen over een periode, delen door 2 of door 3, een maand zonder verdeelperiode, geen Uber-dubbeltelling en "geen kostenaandeel".
- Chiron en de andere pagina's blijven ongemoeid.
