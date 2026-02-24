
# Notificatieweergave optimaliseren

## Huidige problemen (getest)

- **Mobiel**: De notificaties openen als een kleine popover (320px breed, max 320px hoog) die over de chatinterface valt. Dit is onhandig op een klein scherm en sluit niet aan bij de ChatGPT-stijl ervaring.
- **Geen navigatie**: Klikken op een notificatie markeert deze als gelezen, maar navigeert niet naar de bijbehorende rit of pagina.
- **Visueel monotoon**: Alle notificaties zien er identiek uit (zelfde emoji, zelfde layout). Er is geen groepering of onderscheid tussen gelezen/ongelezen buiten een klein bolletje.
- **Hardcoded taal**: Teksten als "Meldingen" en "Alles gelezen" zijn hardcoded in het Nederlands, niet via het i18n-systeem.
- **Geen lege-state met context**: De lege state ("Geen meldingen") is kaal en biedt geen uitleg.

## Oplossing

### 1. Mobiel: Sheet in plaats van Popover

Op mobiel wordt de notificatielijst geopend als een **full-height Sheet** (drawer van onderaf) in plaats van een kleine popover. Dit past beter bij de mobiele ervaring en geeft meer ruimte.

- Gebruik `useIsMobile()` om te detecteren of we op mobiel zitten
- Op mobiel: open een `Sheet` component (van onderaf, ~85vh hoogte)
- Op desktop: behoud de huidige `Popover`

### 2. Navigatie bij klik

Wanneer een notificatie een `ride_id` heeft, navigeert een klik naar de betreffende pagina:
- Business-gebruikers: `/business/bookings` (met eventueel de rit-ID)
- Klanten: `/portal/activity`

### 3. Verbeterd visueel ontwerp

- Grotere, duidelijkere iconen per notificatietype
- Duidelijker visueel verschil tussen gelezen en ongelezen (lichtere achtergrondkleur voor ongelezen)
- Swipe-to-dismiss of dismiss-knop per notificatie op mobiel
- Betere tijdweergave

### 4. Taalondersteuning

Verplaats hardcoded teksten naar de i18n-bestanden (nl, en, fr, de) voor "Meldingen", "Alles gelezen", "Geen meldingen".

## Technische aanpak

### NotificationBell.tsx

De component wordt opgesplitst in twee weergavemodi:

```text
Desktop (bestaand, verbeterd):
+---------------------------+
| Meldingen    [Alles gelezen] |
|------------------------------|
| [icon] Boeking bevestigd   * |
|   Rit naar Antwerpen         |
|   3 dagen geleden            |
|------------------------------|
| [icon] Chauffeur toegewezen  |
|   Jan rijdt uw rit           |
|   4 dagen geleden            |
+------------------------------+

Mobiel (nieuw - Sheet):
+----------------------------------+
| [X]  Meldingen  [Alles gelezen]  |
|----------------------------------|
| [icon] Boeking bevestigd       * |
|   Rit naar Antwerpen     >      |
|   3 dagen geleden               |
|----------------------------------|
| [icon] Chauffeur toegewezen      |
|   Jan rijdt uw rit         >    |
|   4 dagen geleden               |
|                                  |
|          (meer ruimte)           |
+----------------------------------+
```

### Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/notifications/NotificationBell.tsx` | Mobiel: Sheet ipv Popover, navigatie bij klik, verbeterd visueel ontwerp |
| `src/i18n/locales/nl/common.json` | Toevoegen: "notifications.title", "notifications.markAllRead", "notifications.empty" |
| `src/i18n/locales/en/common.json` | Idem Engelse vertalingen |
| `src/i18n/locales/fr/common.json` | Idem Franse vertalingen |
| `src/i18n/locales/de/common.json` | Idem Duitse vertalingen |

### Implementatiedetails

**NotificationBell.tsx wijzigingen:**
- Import `useIsMobile`, `Sheet`, `SheetContent`, `SheetHeader`, `useNavigate`, `useTranslation`
- Conditioneel renderen: `isMobile ? <Sheet> : <Popover>`
- Sheet: `side="bottom"` met `className="h-[85vh]"` en ScrollArea erin
- onClick per notificatie: `markAsRead(n.id)` + als `n.ride_id` aanwezig, navigeer naar de juiste pagina
- Voeg `ChevronRight` icoon toe bij notificaties met `ride_id` om navigatie aan te duiden
- Gebruik `t('notifications.title')` etc. voor vertalingen

**i18n toevoegingen (per taal):**
```text
"notifications": {
  "title": "Meldingen" / "Notifications" / "Notifications" / "Benachrichtigungen",
  "markAllRead": "Alles gelezen" / "Mark all read" / "Tout lu" / "Alle gelesen",
  "empty": "Geen meldingen" / "No notifications" / "Aucune notification" / "Keine Benachrichtigungen"
}
```
