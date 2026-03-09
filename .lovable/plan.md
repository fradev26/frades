

## Plan: Chat & Dashboard preview verticaal stapelen + brede chat op desktop

### Wijziging

In `src/pages/business/BusinessLanding.tsx`, de split preview sectie (regel 72-111) aanpassen:

1. **Grid verwijderen** — van `grid md:grid-cols-2` naar `flex flex-col gap-12` zodat beide elementen altijd onder elkaar staan
2. **Chat mockup breed op desktop** — de chat container krijgt `max-w-3xl mx-auto` zodat hij op desktop breder wordt weergegeven, vergelijkbaar met de echte chat-interface
3. **ChatMockup component** — chatbubbels krijgen iets meer ruimte: `max-w-[70%]` i.p.v. `max-w-[80%]` en de chat krijgt een minimale hoogte (`min-h-[320px]`) voor een realistischer desktopgevoel
4. **Dashboard preview** — ook `max-w-4xl mx-auto` voor consistente centrering

### Bestand
`src/pages/business/BusinessLanding.tsx` — alleen de split preview sectie (regels 72-111) en kleine styling tweaks aan ChatMockup

