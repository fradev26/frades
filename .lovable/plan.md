
# Fix: Portalpagina's tonen in plaats van AI-chat overlay

## Probleem

De fullscreen FradeX-chat in `MobileBottomNav.tsx` wordt getoond op **elke** route voor ingelogde klanten. Wanneer een klant via het hamburgermenu naar bijv. "Mijn ritten", "Wallet" of "Account" navigeert, blijft de chat-overlay zichtbaar en bedekt de eigenlijke pagina-inhoud.

Het business-dashboard lost dit correct op: de fullscreen chat wordt **alleen** getoond op `/business` (het dashboard). Op alle andere business-pagina's wordt gewone content getoond met een eenvoudige header.

## Oplossing

Dezelfde aanpak als het business-dashboard: de fullscreen chat-overlay alleen tonen op de homepagina (`/`). Op portalpagina's (`/portal/*`, `/faq`, `/contact`, etc.) wordt de overlay niet gerenderd, zodat de eigenlijke pagina zichtbaar is. Een eenvoudige header met terug-naar-chat knop en notificaties wordt getoond op die pagina's.

## Technische aanpak

### MobileBottomNav.tsx

De logica voor `isLoggedInCustomer` wordt opgesplitst:

```text
Route = "/"  (homepage)
  --> Fullscreen FradeX chat (zoals nu)
  --> Header: [hamburger] [FradeX] [reset + bell]

Route = /portal/*, /faq, /contact, etc.
  --> Eenvoudige header: [hamburger/terug] [FRADES] [bell + logout]
  --> Geen chat-overlay, pagina-content is zichtbaar
  --> Geen bottom nav tabs (navigatie via hamburger)
```

Concreet:
- Voeg een `isHomePage` check toe (`location.pathname === "/"`)
- Als `isLoggedInCustomer && isHomePage`: toon fullscreen chat (bestaande code)
- Als `isLoggedInCustomer && !isHomePage`: toon een compacte header met hamburger-menu (zoals BusinessLayout doet voor non-dashboard pagina's), zonder de chat-overlay. De pagina-content erachter wordt gewoon zichtbaar.

### Header.tsx

De bestaande `hideOnMobile` logica moet worden verfijnd: de header moet alleen verborgen worden op de homepagina (waar MobileBottomNav de chat toont), niet op portalpagina's. Echter, aangezien MobileBottomNav nu zelf een header rendert op portalpagina's, kan de originele header verborgen blijven op mobiel voor ingelogde klanten om duplicatie te voorkomen.

**Geen wijziging nodig** -- de huidige logica werkt correct in combinatie met de nieuwe MobileBottomNav header.

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | Opsplitsen: homepage = fullscreen chat, andere pagina's = compacte header zonder chat-overlay |
