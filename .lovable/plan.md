

# Mobiele klantervaring: AI-chat centraal + cookiebanner fix

## Probleem
1. De cookiebanner (z-50) overlapt met de AI-balk + bottom nav (ook z-50) op mobiel
2. De AI-chat zou standaard open moeten zijn -- de chat IS de primaire interface
3. Klanten moeten optioneel handmatig kunnen boeken of ritten beheren via snelknoppen

## Nieuwe visie: AI-first mobiele ervaring

De mobiele klantweergave wordt omgedraaid: in plaats van een website met een AI-knop, wordt het een AI-assistent met optionele navigatie eronder.

```text
+----------------------------------+
| FRADES AI           [Nieuw] [X]  |  header
|                                  |
|  (Sparkles) Hallo! Hoe kan ik   |
|  je helpen?                      |
|                                  |
|  [Rit boeken]  [Mijn ritten]    |  snelknoppen
|  [Prijzen?]    [Annuleren?]     |  suggesties
|                                  |
|  [------Stel een vraag...------] |  input
+----------------------------------+
| [Home] [Activity] [Wallet] [Me]  |  bottom nav
+----------------------------------+
```

## Technische aanpak

### 1. CookieConsent.tsx -- z-index en positie fix
- Mobiel: cookiebanner wordt bovenaan het scherm getoond (top-0 i.p.v. bottom-0 op kleine schermen), zodat hij nooit overlapt met de bottom nav + AI-balk
- Z-index verhogen naar z-[60] zodat hij altijd boven de AI-overlay zit als die open is
- Alternatief: op mobiel `bottom` aanpassen naar `bottom-[calc(theme(spacing.16)+3.5rem)]` om boven de nav + AI-balk te zitten -- maar top-positie is schoner

### 2. CustomerAIAssistant.tsx -- standaard open op mobiel
- De mobiele variant start standaard in "open" modus (inline, niet fullscreen)
- Nieuw concept: de mobiele "open" state is NIET een fullscreen overlay, maar een **inline paneel** dat de pagina-inhoud vervangt/overneemt
- De gesloten state wordt een minimale balk "Stel een vraag..." die weer naar de chat opent
- Toevoegen van **snelactie-knoppen** boven de suggesties:
  - "Rit boeken" -- navigeert naar `/#booking` of scrollt naar BookingWizard
  - "Mijn ritten" -- navigeert naar `/portal/activity`
  - Deze knoppen zijn altijd zichtbaar in de lege chat-state (naast de AI-suggesties)

### 3. MobileBottomNav.tsx -- layout aanpassing
- De AI-balk wordt niet meer als floating element boven de nav getoond
- In plaats daarvan: als de chat open is, neemt het de volledige ruimte boven de bottom nav in (de pagina-inhoud schuift weg)
- De bottom nav blijft altijd zichtbaar als anker

## Bestanden

| Bestand | Actie |
|---------|-------|
| `src/components/layout/CookieConsent.tsx` | Wijzigen -- mobiel naar top-positie, z-index verhogen |
| `src/components/ai/CustomerAIAssistant.tsx` | Wijzigen -- standaard open op mobiel, snelactie-knoppen, inline paneel i.p.v. fullscreen |
| `src/components/layout/MobileBottomNav.tsx` | Wijzigen -- AI-chat inline integreren i.p.v. floating balk |

## Detail: CustomerAIAssistant wijzigingen

De component krijgt een derde visuele modus voor mobiel:

**Gesloten (mobile)**: Compacte balk zoals nu, maar kleiner -- enkel een hint-tekst  
**Open (mobile)**: Inline chatpaneel dat de hele viewport inneemt boven de bottom nav (geen fullscreen overlay met eigen header, maar geintegreerd in de pagina-flow)  
**Open (desktop)**: Blijft zoals nu (fullscreen overlay)

Snelactie-knoppen in de lege chat-state:
- `Car` icoon + "Rit boeken" -- `Link` naar `/` met scroll-to-top
- `Activity` icoon + "Mijn ritten" -- `Link` naar `/portal/activity`

Deze knoppen verschijnen als prominente kaarten boven de tekstsuggesties, met een visueel onderscheid (filled/outlined buttons vs tekst-suggesties).

## Detail: CookieConsent positie

Op mobiel verschuift de banner naar de bovenkant:
```
md:bottom-0 bottom-auto top-0   (mobiel: top, desktop: bottom)
md:slide-in-from-bottom  slide-in-from-top  (animatie-richting)
```

Dit voorkomt elke overlap met de bottom nav zone, ongeacht hoeveel elementen daar zijn.

