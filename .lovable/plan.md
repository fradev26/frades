
Doel: het iOS-glitchprobleem van het plusje oplossen door de FAB niet langer als losse “fixed” knop met `pb-safe` op zichzelf te renderen, maar als stabiele floating action button boven de bottom nav en safe area.

Aanpak

1. Analyse en oorzaak
- De knop zit nu in `QuickBookRideSheet.tsx` als `fixed bottom-24 ... pb-safe`.
- Op iOS veroorzaakt `padding-bottom: env(safe-area-inset-bottom)` op de knop zelf vaak een visuele/glitchy cirkel: de knophoogte verandert, de inhoud verschuift, en de border-radius rendert onstabiel.
- De bottom nav gebruikt ook al `pb-safe`, dus de FAB moet daar boven gepositioneerd worden, niet zelf extra safe-area padding krijgen.

2. Wijziging in `src/components/driver/QuickBookRideSheet.tsx`
- Verplaats de layout-verantwoordelijkheid van de FAB naar een vaste wrapper:
  - wrapper met `fixed right-4 z-40`
  - onderpositie via `bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)]` of equivalente Tailwind arbitrary value
- Verwijder `pb-safe` van de knop zelf
- Maak de knop visueel consistenter:
  - vaste maat `h-14 w-14`
  - `rounded-full`
  - duidelijke center alignment
  - sterkere maar nette shadow
  - eventueel subtiele ring/border voor schonere iOS-weergave
- Zorg dat alleen de wrapper fixed is; de knop zelf blijft een normale ronde button binnen die wrapper

3. Kleine visuele verfijning
- Plus-icoon optisch beter centreren
- Indien nodig knop iets groter maken (`h-15 w-15` / 60px) of iets meer afstand van de rand geven
- Hover/active styling behouden binnen bestaand design systeem (`variant="taxi"`)

4. Controle op interactie met layout
- `DayPlanningTab.tsx` hoeft functioneel niet te veranderen, behalve als extra bottom space nodig blijkt voor de laatste card zodat de FAB niets afdekt
- `DriverBottomNav.tsx` blijft zoals die is; de FAB wordt hier expliciet boven gepositioneerd
- Geen backend- of datamodelwijzigingen nodig

Verwachte uitkomst
- Geen vervormde of “geglitchte” weergave meer op iOS
- FAB staat stabiel boven de bottom navigation en home-indicator
- De knop oogt als een nette floating action button in plaats van een afgekapte of verkeerd gepadde cirkel

Technische details
- Huidige foutpatroon:
```text
Button = fixed + rounded-full + h/w + pb-safe
=> extra internal padding in een ronde knop
=> iOS rendering / sizing glitch
```

- Gewenst patroon:
```text
Fixed wrapper
  └── ronde knop zonder safe-area padding
Bottom offset = nav height + safe-area + marge
```

Bestanden
- `src/components/driver/QuickBookRideSheet.tsx` — FAB-positionering en styling corrigeren
- Mogelijk `src/components/driver/tabs/DayPlanningTab.tsx` — alleen extra bottom spacing indien nodig
