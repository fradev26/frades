

# Tabs toevoegen: "FradeX assistent" en "Boeken" op mobiel homepage

## Wat verandert er?

Op de mobiele homepagina voor ingelogde klanten komen twee tabs onder de header:
- **FradeX assistent** (was "Home") -- de huidige fullscreen AI-chat
- **Boeken** -- het originele boekingsformulier (BookingWizard)

```text
+----------------------------------+
| [hamburger]  FradeX  [reset][bell]|  <-- Header (ongewijzigd)
|----------------------------------|
| [FradeX assistent]  [Boeken]     |  <-- Nieuwe tab-balk
|----------------------------------|
| (Tab-inhoud neemt rest in)       |
+----------------------------------+
```

Het hamburgermenu-item "Home" wordt ook hernoemd naar "FradeX assistent".

## Technische aanpak

### 1. MobileBottomNav.tsx

- Voeg een `activeTab` state toe: `"chat" | "book"` (default `"chat"`)
- Onder de bestaande header, voeg een tab-balk toe met twee knoppen (gestyled als tabs via Radix Tabs of eenvoudige knoppen)
- Bij tab `"chat"`: toon `CustomerAIAssistant` (huidige gedrag)
- Bij tab `"book"`: toon `BookingWizard` in een scrollbare container
- Reset-knop alleen tonen wanneer de chat-tab actief is
- Hamburgermenu: hernoem "Home" label naar "FradeX assistent" (via i18n key of inline)

### 2. Vertalingen (4 talen)

Nieuwe keys toevoegen aan `navigation.json` voor alle talen:
- `"fradeXAssistant"`: "FradeX assistent" (NL), "FradeX Assistant" (EN), "FradeX Assistent" (DE), "Assistant FradeX" (FR)
- `"book"`: "Boeken" (NL), "Book" (EN), "Buchen" (DE), "Reserver" (FR)

De bestaande "home" key in het hamburgermenu wordt vervangen door de nieuwe `"fradeXAssistant"` key.

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | Tab-state toevoegen, tab-balk renderen, conditioneel chat of BookingWizard tonen, menu-label hernoemd |
| `src/i18n/locales/nl/navigation.json` | Keys `fradeXAssistant` en `book` toevoegen |
| `src/i18n/locales/en/navigation.json` | Keys `fradeXAssistant` en `book` toevoegen |
| `src/i18n/locales/de/navigation.json` | Keys `fradeXAssistant` en `book` toevoegen |
| `src/i18n/locales/fr/navigation.json` | Keys `fradeXAssistant` en `book` toevoegen |

