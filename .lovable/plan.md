# Onderzoek: Resultaat (Totaal) tegenover Openstaand saldo

Nagerekend met de productiedata van 29/10/2026 rond 09:40 UTC. Ik gebruikte exact dezelfde rekenregels als de pagina (`computeRange` bij Totaal, `computeBalance` en `cumulativeResult` voor het saldo). Er is niets gewijzigd.

## Kernpunt

Om 09:33 UTC vandaag werden de drie startsaldi opnieuw vastgezet via "Herberekenen". **Met de huidige data zijn beide bedragen nu op de cent gelijk.** Het verschil dat je zag, kwam van de vorige startsaldi (vastgezet op 19/10 om 10:03 UTC), die intussen verouderd waren.

Maandbereik bij Totaal: **mei 2025 t.e.m. oktober 2026**, de lopende maand inbegrepen. Mei 2025 is de eerste maand met een kostenlijn. Het saldo telt ook t.e.m. oktober 2026. Ritten en dagontvangsten bestaan pas vanaf augustus 2025. Er zijn geen correcties of terugbetalingen.

## Per chauffeur

### Avry Abey
| | Bedrag |
|---|---:|
| Resultaat (Totaal, 05/2025–10/2026) | −8.370,17 |
| Openstaand saldo nu (−10.893,40 + okt. 2.523,23) | −8.370,17 |
| Verschil nu | 0,00 |
| cumulativeResult t.e.m. 09/2026 = actief startsaldo | −10.893,40 = −10.893,40 |
| Vorig startsaldo (19/10) | −11.044,42 |
| Verschil vóór herberekenen | +151,02 |
| waarvan urenverdeling (Brandstof/laden + Onderhoud naar uren, alle maanden) | +151,02 |
| waarvan later ingevoerde of gewijzigde dagontvangsten | 0,00 |
| waarvan kostenwijzigingen | 0,00 |

### Jasper Descamps
| | Bedrag |
|---|---:|
| Resultaat (Totaal) | 693,85 |
| Openstaand saldo nu (1.306,79 + okt. −612,94) | 693,85 |
| Verschil nu | 0,00 |
| cumulativeResult t.e.m. 09/2026 = actief startsaldo | 1.306,79 = 1.306,79 |
| Vorig startsaldo (19/10) | 1.198,60 |
| Verschil vóór herberekenen | +108,19 |
| waarvan urenverdeling | +100,15 |
| waarvan dagontvangsten van vóór oktober, vanochtend aangepast (08:34–08:56 UTC) | +8,04 |
| waarvan kostenwijzigingen | 0,00 |

De +8,04 is een nettobedrag. Twee nieuwe dagen (09/07 en 27/08, samen +184,05 excl. btw) min −176,01 door aangepaste bedragen op 13 bestaande dagen. Die dagen liggen tussen april en augustus 2026. Door de aangepaste uren verschuift ook de urenverdeling. Dat zit al in de +100,15.

### Thomas Vancoillie
| | Bedrag |
|---|---:|
| Resultaat (Totaal) | 1.680,19 |
| Openstaand saldo nu (1.426,66 + okt. 253,53) | 1.680,19 |
| Verschil nu | 0,00 |
| cumulativeResult t.e.m. 09/2026 = actief startsaldo | 1.426,66 = 1.426,66 |
| Vorig startsaldo (19/10) | 1.677,82 |
| Verschil vóór herberekenen | −251,16 |
| waarvan urenverdeling | −251,17 (afronding 0,01) |
| waarvan dagontvangsten / kosten | 0,00 |

De urenverdeling verschuift alleen kosten tussen de chauffeurs: +151,02 + 100,15 − 251,17 = 0.

## Geen oorzaak (nagekeken)
- **Maandbereik:** hetzelfde. Beide rekenen t.e.m. oktober en geen van beide heeft data vóór mei 2025.
- **Omzetdefinitie:** dezelfde. Ritten tellen per operationele dag (04:00), dagontvangsten per kalenderdag, ÷1,06 en externe omzet gespreid over de maanden. Ik vond per maand geen enkel verschil.
- **Kostentoewijzing:** dezelfde verdeelperiodes, terugval en urenverdeling. Per maand zijn de bedragen identiek.

## Gelijk na "Herberekenen"?
Ja, en dat is vandaag om 09:33 ook zo gebeurd. Bij Totaal zijn beide bedragen gelijk zolang:
1. er geen correcties of terugbetalingen zijn. Die tellen wel in het saldo en bewust niet in Totaal.
2. er na het vastzetten niets verandert aan kosten, uren of dagontvangsten van vóór oktober. Anders verschijnt "Startsaldo verouderd" tot je herberekent.

## Voorgestelde wijzigingen (nog niet uitvoeren)
1. **Rijenlimiet (echt risico):** de pagina Kost / Opbrengst haalt dagontvangsten en ritten in één keer op. De database geeft per opvraging maximaal 1.000 rijen terug. Er zijn nu 500 dagontvangsten. Boven 1.000 valt Totaal stil te laag uit, terwijl het saldo (in de database berekend) alles meetelt. Voorstel: in `useProfitability` per 1.000 rijen ophalen tot alles binnen is, voor ritten, dagontvangsten en kosten. Plus een test die controleert dat er meer dan 1.000 rijen samengevoegd worden.
2. **Afstemregel op de saldokaart (optioneel):** bij Totaal een regel "Resultaat Totaal € X = saldo € Y" tonen. Wijken ze af, dan staat de oorzaak erbij: verouderd startsaldo (met bedrag) en/of correcties/terugbetalingen (met bedrag). Zo is een verschil altijd meteen te verklaren.
3. **Opmerking over de data, geen code:** Jasper heeft twee identieke regels externe omzet voor oktober 2026, telkens 69,95. Kijk na of dat een dubbele invoer is.
