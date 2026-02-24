

# AI presets tonen invulvensters in de chat

## Wat verandert er?

Wanneer een gebruiker op een preset-suggestie klikt, verschijnt er een interactief invulformulier (kaart) in de chat in plaats van dat de tekst direct als bericht wordt verstuurd. Na het invullen en bevestigen wordt een gestructureerd bericht naar de AI gestuurd met de ingevulde data.

```text
Gebruiker klikt "Wat zijn mijn geplande ritten?"
        |
        v
+----------------------------------+
| Mijn ritten filteren             |
| [Status: Alle ▼]                 |
| [Van datum: ___] [Tot: ___]      |
| [Zoeken]                         |
+----------------------------------+
        |  (na klik "Zoeken")
        v
Bericht naar AI: "Toon mijn ritten met status X van datum Y tot Z"
```

## Preset-formulieren

| Preset | Formuliervelden | Verzonden bericht |
|--------|----------------|-------------------|
| **Boek een rit** | Schakelt naar Boeken-tab (ongewijzigd) | - |
| **Wat zijn mijn geplande ritten?** | Status (dropdown: Alle/Gepland/Voltooid/Geannuleerd), Periode (Van/Tot datumvelden) | "Toon mijn ritten [status] [van] [tot]" |
| **Hoe werken de prijzen?** | Rittype (knoppen: Stadsrit/Luchthaven/Per uur/Evenement) | "Wat zijn de prijzen voor [type]?" |
| **Wat is het annuleringsbeleid?** | Geen formulier, wordt direct verstuurd (ongewijzigd) | Direct naar AI |

## Technische aanpak

### 1. Nieuw component: `PresetFormCard.tsx`

Een React-component dat verschillende formuliervarianten rendert op basis van een `preset` prop:

- **rides**: Status-dropdown + Van/Tot datumvelden + "Zoeken" knop
- **pricing**: Rittype-selectieknoppen (toggle group) + "Bekijk prijzen" knop

Bij submit roept het een `onSubmit(formattedMessage: string)` callback aan die het gestructureerde bericht doorstuurt naar de `send()` functie.

### 2. Wijziging: `CustomerAIAssistant.tsx`

- Nieuwe state: `activePresetForm: "rides" | "pricing" | null`
- Bij klik op een preset:
  - "Boek een rit" → `onSwitchToBook()` (ongewijzigd)
  - "Wat zijn mijn geplande ritten?" → `setActivePresetForm("rides")`
  - "Hoe werken de prijzen?" → `setActivePresetForm("pricing")`
  - "Wat is het annuleringsbeleid?" → `send(text)` (ongewijzigd)
- Het formulier wordt gerenderd boven het invoerveld (of als een kaart in de berichtenlijst)
- Na submit: formulier verdwijnt, gestructureerd bericht wordt verzonden via `send()`

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/ai/PresetFormCard.tsx` | **Nieuw** - Formuliercomponent met rides/pricing varianten |
| `src/components/ai/CustomerAIAssistant.tsx` | State + logica toevoegen voor preset-formulieren, preset-klik handlers aanpassen |

