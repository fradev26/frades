
# AI Assistent: Fullscreen Chat Modus

## Overzicht
De AI-assistent schakelt over naar een fullscreen overlay wanneer een gebruiker een vraag stelt. De zoekbalk blijft als startpunt, maar zodra er interactie is, opent een volledig schermvullende chatinterface met een professionele layout.

## Visueel ontwerp

### Gesloten staat (ongewijzigd)
De zoekbalk bovenaan het dashboard blijft zoals hij is.

### Fullscreen chat staat
```text
+---------------------------------------------------------------+
|  [Sparkles] FRADES AI  |  Zakelijke assistent    |  [X Sluiten] |
+---------------------------------------------------------------+
|                                                               |
|  Welkom! Ik ben de FRADES AI-assistent...                     |
|  [Suggestie 1] [Suggestie 2] [Suggestie 3]                   |
|                                                               |
|                          Gebruiker: "Boek een rit..."   [-->] |
|                                                               |
|  [Sparkles] AI:                                               |
|  Ik ga een luchthavenrit voor u boeken...                     |
|                                                               |
|  +-- Boekingsstappen --------------------------------+        |
|  | 1. [v] Rittype bepaald: Luchthaven                |        |
|  | 2. [v] Datum/tijd: ma 24 feb, 09:00               |        |
|  | 3. [v] Passagiers: 3                              |        |
|  | 4. [ ] Wacht op bevestiging...                    |        |
|  +---------------------------------------------------+        |
|                                                               |
|  +-- Bevestigingskaart ------------------------------+        |
|  | Luchthavenrit bevestigen                          |        |
|  | Van: Kantoor  |  Naar: Brussels Airport           |        |
|  | [Bevestigen]  [Annuleren]                         |        |
|  +---------------------------------------------------+        |
|                                                               |
+---------------------------------------------------------------+
| [textarea: Stel een vraag...]              [Verstuur knop]    |
+---------------------------------------------------------------+
```

## Wat er verandert

### `BusinessAIAssistant.tsx`
- De open-staat wisselt van een klein floating paneel (380px breed, rechtsonder) naar een **fullscreen overlay** (`fixed inset-0 z-50`) met een gecentreerde chat-container (`max-w-3xl`).
- De chatberichten krijgen meer ruimte (max-w-[75%] per bericht).
- Suggestieknoppen worden horizontaal weergegeven als chips.
- Een nieuw "Nieuw gesprek" knop in de header om de chat te resetten.
- De scrollarea neemt de volledige beschikbare hoogte in.

### `AIConfirmationCard.tsx`
- Geen wijzigingen nodig, past zich aan in de bredere layout.

### `BusinessLayout.tsx`
- Geen wijzigingen nodig. De zoekbalk blijft in de header; de fullscreen overlay legt zich erbovenop.

## Boekingsstappen-indicator
Wanneer de AI een boeking verwerkt, worden de stappen visueel weergegeven in het chatvenster als een stappenbalk. Dit wordt client-side gerenderd door het AI-antwoord te parsen op gestructureerde markers (bijv. `[STEP:1:done:Rittype bepaald]`). De edge function stuurt deze markers mee in het antwoord wanneer een `book_ride` tool-call wordt verwerkt.

De stappen zijn:
1. Rittype bepaald
2. Route & tijd ingesteld
3. Passagiers & details
4. Wacht op bevestiging
5. Boeking voltooid

## Technische details

### Nieuw component: `BookingStepsIndicator`
Een klein component dat een lijst van stappen rendert met check-iconen voor voltooide stappen en een loading-indicator voor de actieve stap. Dit wordt inline in de chat weergegeven als onderdeel van het AI-antwoord.

### Wijzigingen in `BusinessAIAssistant.tsx`
- Verander de open-staat container van `fixed bottom-6 right-6 w-[380px]` naar `fixed inset-0 z-50 bg-background/95 backdrop-blur-sm`
- Binnenin: een `max-w-3xl mx-auto` container met header, scrollbare berichten, en input onderaan
- Parse AI-berichten op `[STEP:...]` markers en render die als `BookingStepsIndicator`
- Voeg "Nieuw gesprek" knop toe in de header
- Voeg ESC-toets support toe om te sluiten

### Wijzigingen in edge function (`business-ai-chat`)
- Bij het verwerken van `book_ride` tool-calls, stuur stap-markers mee in de response zodat de frontend de voortgang kan tonen
