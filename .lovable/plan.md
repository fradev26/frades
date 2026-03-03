

## FradeX AI verbergen voor niet-ingelogde gebruikers

### Wat verandert er?

De AI-assistent (FradeX) wordt alleen getoond aan ingelogde gebruikers. Gasten zien de zoekbalk / chat niet meer.

### Wijzigingen

#### 1. Header.tsx -- Desktop AI-balk verbergen voor gasten
Op regel 132 wordt een extra conditie toegevoegd: de `CustomerAIAssistant` wordt alleen gerenderd wanneer `user` beschikbaar is. Gasten zien een lege ruimte (de navigatielinks staan al rechts).

#### 2. CustomerAIAssistant.tsx -- Vangnet toevoegen
Als extra beveiliging wordt een early return `null` toegevoegd wanneer `!user`. Dit voorkomt dat de AI-chat per ongeluk ergens anders wordt getoond aan niet-ingelogde bezoekers.

### Overzicht

| Bestand | Wijziging |
|---|---|
| `src/components/layout/Header.tsx` | `user &&` conditie toevoegen rond de AI-balk |
| `src/components/ai/CustomerAIAssistant.tsx` | Early return `null` bij `!user` |

### Resultaat
- **Gast (niet ingelogd)**: Geen AI-assistent zichtbaar, niet op desktop en niet op mobiel
- **Ingelogd**: Geen verandering, FradeX werkt zoals voorheen

