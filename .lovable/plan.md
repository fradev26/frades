

# AI-zoekbalk centraal in de header plaatsen (desktop)

## Wat verandert
De desktop header wordt herstructureerd van een twee-kolom layout (logo links, nav rechts) naar een drie-kolom layout:
- **Links**: Logo
- **Midden**: AI-zoekbalk (gecentreerd, flex-1)
- **Rechts**: Navigatielinks + Services dropdown + Language switcher + Login/Avatar

## Technische aanpak

### Bestand: `src/components/layout/Header.tsx`

De huidige `flex items-center justify-between` container met logo + nav wordt opgesplitst in drie groepen:

```text
[Logo]     [-------- Vraag iets aan FRADES AI... --------]     [Nav] [Services] [Lang] [Login]
 flex-shrink-0          flex-1 max-w-md mx-auto                    flex-shrink-0
```

Concreet:
1. De `CustomerAIAssistant` verplaatsen van binnen de `<nav>` naar een eigen `<div>` als middelste element
2. De wrapper div krijgt `flex-1 flex justify-center max-w-md px-4` zodat de balk gecentreerd is maar niet te breed wordt
3. De nav-items en auth-knoppen blijven rechts in hun eigen `<nav>` blok
4. De balk wordt alleen getoond op niet-admin/business/chauffeur pagina's (zelfde conditie als nu)
5. Op pagina's waar de AI-balk niet getoond wordt, wordt het midden-element leeg gelaten zodat de layout consistent blijft

Alleen `Header.tsx` wordt aangepast. Geen andere bestanden.
