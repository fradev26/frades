
# Klantenmobiel omzetten naar Business-stijl (ChatGPT-stijl)

## Wat verandert er?

De mobiele weergave voor gewone klanten krijgt dezelfde opzet als het zakelijke dashboard:
- **Header**: Hamburgermenu (links) | FradeX titel (midden) | Reset + Notificatiebel (rechts)
- **Volledig scherm FradeX chat** onder de header
- **Bottom nav tabs verdwijnen** -- navigatie verhuist naar het hamburgermenu

```text
Huidige situatie (klant mobiel):
+----------------------------------+
| [FRADES logo]        [avatar]    |  <-- Header
|----------------------------------|
| [FradeX header + close/reset]    |  <-- AI assistant eigen header (dubbel)
| [Chat berichten]                 |
| [Input veld]                     |
|----------------------------------|
| Home | Activity | Wallet | Account|  <-- Bottom nav tabs
+----------------------------------+

Nieuwe situatie (zoals business):
+----------------------------------+
| [☰]      FradeX      [↻] [🔔]  |  <-- Enkele header
|----------------------------------|
| [Chat berichten]                 |
| [Quick actions + suggesties]     |
| [Input veld]                     |
+----------------------------------+

Hamburgermenu (Sheet links):
+---------------------------+
| [FRADES logo]             |
| Voornaam Achternaam       |
|---------------------------|
| 🏠 Home / Boek rit       |
| 📋 Mijn ritten            |
| 💳 Wallet                 |
| 👤 Account                |
| ❤️ Voorkeuren             |
|---------------------------|
| 🚪 Uitloggen              |
+---------------------------+
```

## Technische aanpak

### 1. MobileBottomNav.tsx -- Omzetten naar ChatGPT-stijl layout

Voor ingelogde klanten (niet-business, niet-admin, niet-driver) op mobiel:

- Verwijder de bottom nav tabs
- Voeg een **header** toe met:
  - Links: hamburger `Menu` knop die een `Sheet` opent
  - Midden: FradeX label met Sparkles icoon
  - Rechts: Reset-knop + `NotificationBell`
- Render de `CustomerAIAssistant` met `variant="inline"` (nieuw) onder de header, die alle resterende ruimte inneemt
- Het hamburgermenu (Sheet, `side="left"`) bevat de navigatie-items: Home, Mijn ritten, Wallet, Account, Voorkeuren + Uitloggen

### 2. CustomerAIAssistant.tsx -- Nieuwe `variant="inline"` toevoegen

- Voeg een `"inline"` variant toe (vergelijkbaar met `BusinessAIAssistant`'s inline variant)
- Deze variant toont **geen eigen header** (header wordt door MobileBottomNav beheerd)
- Accepteert een `onResetRef` prop zodat de header de reset-knop kan aansturen
- Chat-berichten en input nemen de volledige beschikbare ruimte in

### 3. Header.tsx -- Verberg op mobiel voor ingelogde gewone klanten

- Voor ingelogde gewone klanten (niet-admin, niet-driver, niet-business) op mobiel: verberg de vaste header, want MobileBottomNav neemt de volledige schermervaring over
- Desktop header blijft ongewijzigd

### 4. Index.tsx -- Conditioneel renderen op mobiel

- Op mobiel voor ingelogde klanten: de homepagina-content (hero, services, footer) wordt niet meer getoond, aangezien de FradeX chat het volledige scherm overneemt
- De BookingWizard en services blijven beschikbaar via de Quick Actions in de chat en via het hamburgermenu

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | Volledige herstructurering: header + hamburger menu + inline chat (geen bottom tabs meer voor ingelogde klanten) |
| `src/components/ai/CustomerAIAssistant.tsx` | Nieuwe `variant="inline"` toevoegen met `onResetRef` prop (geen eigen header) |
| `src/components/layout/Header.tsx` | Verbergen op mobiel voor ingelogde gewone klanten |
| `src/pages/Index.tsx` | Conditioneel: op mobiel voor ingelogde klant direct FradeX tonen (via MobileBottomNav) |

## Wat blijft hetzelfde

- Desktop ervaring voor klanten: ongewijzigd
- Gasten (niet ingelogd): behouden de huidige bottom nav met Home/FAQ/Login
- Business, admin en driver routes: ongewijzigd
- Notificatie-optimalisatie (Sheet op mobiel): wordt hergebruikt
- FradeX AI chat logica (streaming, suggesties, quick actions): ongewijzigd
