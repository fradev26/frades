

# Klant AI-assistent toevoegen aan de klantomgeving

## Overzicht
Een AI-assistent zoekbalk toevoegen aan de klantomgeving (niet-zakelijk), met twee visuele modi:
- **Desktop**: subtiele zoekbalk in de header-zone, vergelijkbaar met de business-variant maar kleiner en discreter
- **Mobiel**: de zoekbalk wordt het centrale element van de navigatie -- prominent geplaatst boven de bottom nav, als het focuspunt van de interface

Daarnaast wordt de bestaande business-assistent op mobiel ook prominenter getoond (consistent gedrag).

## Wat de klant-assistent kan

De klant-assistent heeft andere tools dan de zakelijke variant:
- **Ritten opvragen**: eigen geplande en afgelopen ritten bekijken
- **FAQ beantwoorden**: veelgestelde vragen over FRADES, prijzen, diensten
- **Rit boeken**: doorverwijzen naar het boekingsformulier of direct helpen
- **Status opvragen**: status van een lopende rit

## Technische aanpak

### 1. Nieuwe edge function: `customer-ai-chat`
Een aparte edge function voor klant-context (geen zakelijke data-isolatie nodig). Tools:
- `list_my_rides` -- haalt ritten op voor de ingelogde klant
- `get_ride_status` -- geeft status van een specifieke rit
- `get_faq` -- beantwoordt veelgestelde vragen uit een vaste kennisbank
- Systeem-prompt gericht op klantenservice, niet op zakelijk beheer

### 2. Nieuw component: `CustomerAIAssistant.tsx`
Herbruikbaar component, gebaseerd op dezelfde architectuur als `BusinessAIAssistant`:
- Gesloten state: zoekbalk
- Open state: fullscreen chat overlay
- SSE streaming, markdown rendering

### 3. Desktop integratie
De zoekbalk wordt getoond op klantpagina's (Index, portal-pagina's, service-pagina's) als een subtiele balk:
- Geplaatst in de **Header** component, rechts van de navigatie-links of als een compacte balk onder de header
- Alleen zichtbaar op `md:` schermen en groter
- Kleiner dan de business-variant: een compact `Search` icoon met tekst dat opent naar de fullscreen overlay

### 4. Mobiel integratie
Op mobiel wordt de zoekbalk het centrale element:
- Geplaatst als een **vaste floating balk** net boven de bottom navigation
- Altijd zichtbaar, prominent gestyled met het Sparkles icoon
- Tikt de gebruiker erop, dan opent dezelfde fullscreen overlay
- De business-variant krijgt dezelfde treatment op mobiel

### 5. Aanpassing MobileBottomNav
De bottom nav krijgt een extra padding-top om ruimte te maken voor de floating AI-balk erboven. Alternatief: de AI-balk wordt geintegreerd als centraal element in de bottom nav zelf (vergelijkbaar met een FAB-patroon).

## Bestanden

| Bestand | Actie |
|---------|-------|
| `supabase/functions/customer-ai-chat/index.ts` | Nieuw -- edge function met klant-tools |
| `src/components/ai/CustomerAIAssistant.tsx` | Nieuw -- klant AI component |
| `src/components/layout/Header.tsx` | Wijzigen -- subtiele AI-balk toevoegen op desktop |
| `src/components/layout/MobileBottomNav.tsx` | Wijzigen -- floating AI-balk boven de nav op mobiel |
| `src/components/business/BusinessLayout.tsx` | Wijzigen -- mobiele AI-balk consistent maken |

## Visueel concept

### Desktop (subtiel in header)
```text
[Logo]  [About] [Services] [FAQ]     [--- Vraag iets aan FRADES AI... ---]  [Login]
```

### Mobiel (centraal element)
```text
+----------------------------------+
|                                  |
|         (pagina-inhoud)          |
|                                  |
+----------------------------------+
| +------------------------------+ |
| |  Sparkles  Stel een vraag... | |  <-- floating AI balk
| +------------------------------+ |
| [Home]  [Activity] [Wallet] [Me] |  <-- bottom nav
+----------------------------------+
```

## Edge function: `customer-ai-chat`

De edge function volgt hetzelfde patroon als `business-ai-chat` maar met:
- Authenticatie vereist (JWT)
- Klant-specifieke system prompt (klantenservice, geen zakelijke termen)
- Tools: `list_my_rides` (filtert op `customer_id = user.id`), `get_ride_status`
- Geen book_ride tool (klanten boeken via het formulier), maar wel doorverwijzing
- Lovable AI gateway met `google/gemini-3-flash-preview`
- Rate limit handling (429/402)

