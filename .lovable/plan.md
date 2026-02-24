
# Mobiele business-weergave: Chat-centrisch herontwerp (ChatGPT-stijl)

## Concept

De mobiele business-ervaring wordt volledig herontworpen rond de AI-chat als centraal element, geinspireerd op ChatGPT. Het huidige dashboard met KPI-kaarten, snelkoppelingen en recente ritten verdwijnt op mobiel en wordt vervangen door een fullscreen chatinterface. Alle functionaliteit is bereikbaar via de chat of via een hamburgermenu.

```text
Huidige mobiele weergave:
+----------------------------------+
| [AI zoekbalk] [Notif] [Logout]   |
| Dashboard-inhoud (KPIs, ritten)  |
| ...                              |
+----------------------------------+
| [Dashboard] [Boekingen] [...]    |
+----------------------------------+

Nieuwe mobiele weergave (ChatGPT-stijl):
+----------------------------------+
| [=] FRADES AI     [+nieuw] [bell]|  <- header met hamburgermenu
|                                  |
|     (Sparkles icoon)             |
|  Hallo! Waarmee kan ik helpen?   |
|                                  |
|  [Boek een rit]                  |  <- voorgestelde acties
|  [Toon mijn ritten deze week]    |
|  [Wat is mijn maandbedrag?]      |
|  [Facturenoverzicht]             |
|                                  |
|                                  |
| [+ Vraag iets...]         [Send] |  <- input onderaan
+----------------------------------+

Na hamburgermenu openen:
+----------------------------------+
| [X]  FRADES                      |
|                                  |
|  Dashboard (overzicht)           |
|  Nieuwe rit boeken               |
|  Mijn boekingen                  |
|  Facturen                        |
|  Teamleden                       |
|  Voorkeuren                      |
|  Bedrijfsprofiel                 |
|                                  |
|  ----                            |
|  Uitloggen                       |
+----------------------------------+
```

## Wijzigingen

### 1. BusinessLayout.tsx -- Mobiel wordt chat-centrisch

De mobiele weergave (`isMobile` branch) verandert volledig:
- Geen `{children}` meer op mobiel -- de chat IS de pagina
- Header: hamburgermenu-icoon (links), titel "FRADES AI" (midden), nieuw-gesprek knop + NotificationBell (rechts)
- Hamburgermenu opent als een Sheet (slide-in vanuit links) met alle navigatielinks uit de huidige sidebar + uitlogknop
- De `BusinessAIAssistant` wordt inline gerenderd (niet als overlay) en neemt het volledige scherm in beslag
- De bestaande `MobileBottomNav` wordt verborgen voor business-routes (komt overeen met de ChatGPT-stijl waar de input onderaan zit)

### 2. BusinessAIAssistant.tsx -- Nieuwe `variant` prop

De component krijgt een `variant` prop: `"default"` (huidig gedrag voor desktop) of `"inline"` (voor mobiel).

In `variant="inline"` modus:
- Geen open/closed toggle -- altijd zichtbaar
- Geen fullscreen overlay -- neemt flex-1 ruimte in van parent
- Welkomstscherm met Sparkles-icoon en 4 suggestieknoppen (contextafhankelijk)
- Input vast onderaan (geen border-t nodig, maakt deel uit van de flow)
- Suggesties worden slimmer: naast de bestaande 3 komen er ook actie-suggesties zoals "Boek een rit" en "Factuuroverzicht"

Suggesties worden uitgebreid:
- "Boek een rit" (nieuwe actie-suggestie)
- "Welke ritten staan er deze week gepland?"
- "Wat is ons lopende maandbedrag?"
- "Toon mijn facturen"

### 3. MobileBottomNav.tsx -- Verberg voor business-routes

De bestaande bottom nav wordt verborgen wanneer `isBusinessRoute === true`, omdat de chatinterface zelf de navigatie vervangt (via hamburgermenu + AI-opdrachten).

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/business/BusinessLayout.tsx` | Mobiele weergave volledig herschrijven: chat fullscreen + hamburgermenu Sheet |
| `src/components/business/BusinessAIAssistant.tsx` | `variant` prop toevoegen, inline modus zonder overlay, uitgebreide suggesties |
| `src/components/layout/MobileBottomNav.tsx` | `isBusinessRoute` check toevoegen om nav te verbergen |

## Technisch detail

### BusinessLayout.tsx (mobiel)

```text
Structure:
<div className="h-screen flex flex-col">
  <!-- Header: fixed -->
  <header>
    <Button onClick={openMenu}><Menu /></Button>
    <span>FRADES AI</span>
    <div>
      <Button onClick={resetChat}><RotateCcw /></Button>
      <NotificationBell />
    </div>
  </header>

  <!-- Chat: flex-1 -->
  <BusinessAIAssistant variant="inline" />

  <!-- Sheet (hamburgermenu) -->
  <Sheet side="left">
    Links naar alle business-pagina's
    + Uitloggen
  </Sheet>
</div>
```

De `{children}` (dashboard-inhoud) wordt op mobiel NIET gerenderd. Wanneer de gebruiker via het hamburgermenu naar bijv. /business/bookings navigeert, toont die pagina zijn eigen layout. Alleen /business (dashboard) wordt vervangen door de chatinterface.

### BusinessAIAssistant.tsx (inline variant)

- `variant="inline"`: rendert als `<div className="flex-1 flex flex-col min-h-0">` met messages area (flex-1 overflow-y-auto) en input area onderaan
- `variant="default"` (of geen prop): behoudt het huidige gedrag (zoekbalk -> fullscreen overlay)
- Nieuwe suggesties array met mix van informatieve vragen en actie-opdrachten

### MobileBottomNav.tsx

Voeg toe aan de bestaande early-return checks:
```text
if (isBusinessRoute) return null;
```

Dit zorgt ervoor dat de bottom nav niet meer overlapt met de chat-input.
