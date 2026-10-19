# Kost / Opbrengst: directe kosten, saldo, nulpunt-prognose en motivatie (ook in de chauffeursapp)

Alles in het Nederlands, bedragen excl. BTW. Chiron en andere pagina's blijven ongemoeid.

## 1. Kosten toewijzen
- Elke kostenlijn krijgt "Gedeeld" of een chauffeur.
- Kost chauffeur per maand = gedeelde kosten / deelnemers in de verdeelperiode + eigen directe kosten (directe kosten tellen ook buiten de verdeelperiode).
- Chauffeurskaart toont: aandeel gedeeld + directe kosten. KPI's, grafieken, ranglijst, break-even en "Kost per chauffeur" (= enkel het gedeelde aandeel) volgen de nieuwe berekening.
- Kostenkaart: keuzelijst per lijn, subtotalen "Gedeeld" en per chauffeur; "Kopieer vorige maand" neemt de toewijzing mee.
- Eenmalige CSV-import (knop op de kostenkaart): kolommen maand, categorie, omschrijving, bedrag, chauffeur (naam of leeg). Voorbeeldscherm per maand: oud totaal, nieuw totaal, verschil, plus fouten (onbekende chauffeur, slecht bedrag). Pas na "Importeren" worden enkel de maanden uit de CSV vervangen, in één transactie.

## 2. Saldo per chauffeur
- Nieuwe saldobewegingen: startsaldo, correctie, terugbetaling (met maand, bedrag, notitie, wie, wanneer).
- "Saldo vastzetten per [maand]": cumulatief resultaat t.e.m. die maand wordt het startsaldo.
- Saldo = startsaldo + maandresultaten erna + correcties + terugbetalingen.
- Ongedaan maken: admin, verplichte reden; het startsaldo wordt gemarkeerd als ingetrokken (niet gewist), reden blijft in de geschiedenis.
- Kaart "Openstaand saldo" per chauffeur: huidig saldo, verlooplijn per maand, lijst met bewegingen.

## 3. Prognose nulpunt
- Weekresultaat = dagontvangsten + voltooide ritten van die week (excl. BTW) min maandkost x 7 / dagen in de maand (operationele week ma 04:00).
- Drie scenario's: tempo laatste 4 weken, gemiddelde laatste 3 maanden, beste maand. Resultaat <= 0 → "geen nulpunt bij dit tempo".
- Uitstapdatum per chauffeur (admin instelbaar; Avry 31/01/2027): verwacht saldo op die datum, benodigde omzet per week en per werkdag.

## 4. Motivatieweergave (enkel vergelijking met zichzelf)
- Referentie: gemiddelde weekomzet over 12 weken vóór 01/10/2026 (admin instelbaar per chauffeur).
- Per week: "EUR X (+Y%) boven je gemiddelde" (groen), reeks "N weken op rij beter", records beste dag/week.
- Afbouwbericht, weekdoel met voortgangsbalk, mijlpalen 25/50/75/100%, omzet per uur vs. eigen gemiddelde.
- Onder gemiddelde: neutrale tekst met wat nodig is om terug op schema te komen. Geen rood, geen ranglijst.
- Eén gedeeld onderdeel, gebruikt in admin (per chauffeur) en in de chauffeursapp.

## 5. Chauffeursapp
- Nieuwe alleen-lezen kaart "Mijn saldo" (in het Verdiensten-tabblad) met saldo, prognose en motivatie.
- Data enkel via een serverfunctie die alleen de gegevens van de ingelogde chauffeur teruggeeft: eigen totale kost per maand (geen kostenlijnen), eigen omzet per dag/week, eigen saldobewegingen, instellingen. Geen gegevens van anderen.
- Zonder startsaldo: "Nog geen saldo vastgezet".

## 6. Tests
- Directe + gedeelde kosten; chauffeur met enkel directe kosten; maand zonder directe kosten.
- Startsaldo + correcties/terugbetalingen; intrekken.
- Drie prognosescenario's incl. "geen nulpunt"; benodigde omzet tot uitstapdatum.
- Referentievergelijking, reeks, records, mijlpalen.
- Serverfunctie: chauffeur A krijgt niets van B; niet-chauffeur krijgt fout (SQL-test via query met twee gesimuleerde gebruikers).
- CSV-parser + voorbeeldberekening.

## Technische details
Migratie (één, additief):
- `monthly_costs.driver_id uuid null` → `drivers.id`.
- `driver_balance_entries` (id, driver_id, month date, type check in ('startsaldo','correctie','terugbetaling'), amount numeric, note, created_by, created_at, revoked_at, revoked_by, revoke_reason); GRANT authenticated/service_role; RLS admin-only (is_admin()); trigger: max. één actief startsaldo per chauffeur, reden verplicht bij intrekken, geen DELETE.
- `driver_balance_settings` (driver_id pk, exit_date, reference_start, reference_end, updated_by/at); RLS admin-only.
- RPC `get_my_balance()` SECURITY DEFINER, `driver_id = get_driver_id()`; levert JSON met maandkost (gedeeld aandeel + direct, zelfde regels als de app), dagontvangsten (date, amount, hours_worked), voltooide ritten per dag, bewegingen, instellingen. GRANT EXECUTE alleen aan authenticated.
- RPC `replace_monthly_costs(p_rows jsonb)` admin-only, vervangt maanden atomair.
- Maandresultaat voor het startsaldo wordt in de browser berekend met dezelfde pure functie en als bedrag bewaard (bevroren).

Code:
- `src/lib/profitability.ts`: ProfCost krijgt driver_id; computeMonth splitst sharedCost/directCost.
- Nieuw `src/lib/driverBalance.ts` (saldo, weekresultaten, prognose, motivatie) + `driverBalance.test.ts`; `src/lib/costCsv.ts` + test.
- `useProfitability.ts` (driver_id), nieuw `useDriverBalance.ts` (admin) en `useMyBalance.ts` (RPC).
- Componenten in `src/components/admin/profitability/`: MonthlyCostsCard (toewijzing, subtotalen), CostImportDialog, BalanceCard, BalanceSettingsDialog; gedeeld `src/components/balance/BalanceMotivation.tsx`.
- Chauffeursapp: `MyBalanceCard` in `EarningsTab.tsx` (+ NL-teksten in driver.json; overige talen NL-fallback).

## Vragen
1. Startsaldo-teken: negatief resultaat = schuld. Tonen we "Openstaand saldo EUR -X" of "Nog af te lossen EUR X"? En telt een terugbetaling (bv. storting van Avry) als positief bedrag dat de schuld verkleint?
2. Avry's ontbrekend loon okt–dec: worden die maanden gewoon zonder loonkost ingevuld (dus enkel minder directe kosten), of wil je een aparte regel?
3. Per welke maand wil je het startsaldo eerst vastzetten — september 2026?
4. "Werkdag" voor de benodigde omzet: dagen met een dagontvangst/rit in de referentieperiode, of vast 5 per week?
5. Moet de kaart in de chauffeursapp voor alle drie zichtbaar zijn, ook als hun saldo positief is (dan zonder afbouw/nulpunt, enkel motivatie)?
6. Referentieperiode: één instelling voor iedereen of per chauffeur?
