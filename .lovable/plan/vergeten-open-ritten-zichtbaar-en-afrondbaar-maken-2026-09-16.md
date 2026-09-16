# Vergeten open ritten zichtbaar en afrondbaar maken

## Vastgestelde oorzaak
De twee nog open ritten staan in de database op **14 en 15 september** en hebben beide status **Bezig**. Ze horen bij dezelfde chauffeur en hetzelfde voertuig. Het dag-/rittenoverzicht haalt momenteel alleen ritten op vanaf het begin van vandaag; daardoor worden deze oudere open ritten niet geladen en kan de afrondknop daar ook niet verschijnen.

## Aanpak
1. **Oudere onafgeronde ritten ophalen**
   - De rittenlijst blijft alle ritten van vandaag en later ophalen.
   - Daarnaast worden oudere ritten met status `pending`, `accepted` of `in_progress` opgehaald voor het toegewezen voertuig.
   - Afgeronde en geannuleerde historische ritten blijven buiten dit overzicht.

2. **Duidelijke sectie “Openstaande ritten”**
   - Toon vergeten ritten bovenaan het Ritten-tabblad, los van de planning van vandaag.
   - Elke openstaande rit toont datum, tijd, traject en status, zodat beide huidige ritten afzonderlijk zichtbaar zijn.
   - Toon bij iedere historische open rit rechtstreeks **Rit afronden**, ook wanneer de status niet alleen `in_progress` maar `pending` of `accepted` is.

3. **Bestaande afrondflow hergebruiken**
   - Open dezelfde afrondflow voor prijs en betaalmethode die chauffeurs nu al gebruiken.
   - Na afronden verdwijnt de rit meteen uit “Openstaande ritten” en worden dag- en weeklijsten vernieuwd.

4. **Controle**
   - Verifiëren dat beide huidige open ritten zichtbaar zijn voor het betreffende chauffeursaccount.
   - Controleren dat elke rit afzonderlijk kan worden afgerond en dat normale ritten van vandaag ongewijzigd blijven.

## Technische details
- De datumfilter in de chauffeursquery wordt uitgebreid met een aparte voorwaarde voor historische, onafgeronde statussen.
- De afgeleide lijst krijgt een eigen `overdueOpenRides`-collectie, zodat meerdere gelijktijdige oude ritten worden getoond; de bestaande enkele `activeRide` is hiervoor niet voldoende.
- Geen wijzigingen aan adminrechten, rittoewijzing of historische voltooide ritten.
