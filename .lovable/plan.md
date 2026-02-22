
# AI-assistent: Direct antwoorden in plaats van terugvragen

## Probleem
De AI-assistent stelt te vaak verduidelijkingsvragen zoals "Bedoel je misschien...?" of "Wilt u dat ik...?" in plaats van direct het antwoord te geven. Dit zorgt voor onnodige heen-en-weer communicatie.

## Oplossing
De system prompt in de edge function `business-ai-chat` wordt aangepast met duidelijke instructies:

### Gedragsregels toevoegen aan system prompt

**Nieuwe regels:**
- **Wees proactief**: Geef direct het antwoord op informatieve vragen. Stel geen "Bedoel je misschien?" of "Wilt u dat ik..." vragen. Zoek de data op en presenteer het resultaat.
- **Gebruik tools direct**: Als een gebruiker vraagt "hoeveel ritten deze maand?", roep direct `list_rides` aan en geef het antwoord. Vraag niet eerst of je mag zoeken.
- **Bevestiging ALLEEN bij wijzigingen**: Vraag WEL altijd bevestiging voordat je data wijzigt: ritten boeken, ritten annuleren, voorkeuren aanpassen, medewerkers toevoegen/verwijderen.
- **Geen follow-up vragen na informatieve antwoorden**: Na het tonen van data, sluit af met het antwoord. Stel niet "Kan ik u verder helpen?" of "Wilt u de details zien?" tenzij het echt relevant is.

## Technisch

### Bestand: `supabase/functions/business-ai-chat/index.ts`

De `buildSystemPrompt` functie (regel 96-124) wordt uitgebreid. De bestaande regelsectie wordt vervangen met scherpere instructies:

```
## Gedrag
1. WEES PROACTIEF: Geef direct antwoord. Gebruik je tools om data op te halen zonder eerst te vragen.
   - FOUT: "Wilt u dat ik de ritten opzoek?"
   - GOED: *roept list_rides aan en toont resultaat*
2. GEEN terugvragen bij informatieve verzoeken. Zoek het op en geef het antwoord.
3. BEVESTIGING VERPLICHT bij wijzigingen:
   - Rit boeken: toon samenvatting, vraag "Zal ik deze rit bevestigen?"
   - Rit annuleren/wijzigen: toon wat er verandert, vraag bevestiging
   - Voorkeuren aanpassen: toon wat er wijzigt, vraag bevestiging
   - Medewerker toevoegen/verwijderen: vraag bevestiging
4. Antwoord in de taal die de gebruiker gebruikt
5. Wees beknopt en professioneel
6. Bij datums: interpreteer relatief aan vandaag
```

Alleen de system prompt in `buildSystemPrompt()` wordt aangepast. Geen andere bestanden wijzigen.
