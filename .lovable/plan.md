# FRADES AI-Assistent voor Business Dashboard

## Overzicht

Een AI-chatassistent in het business dashboard die via natuurlijke taal boekingen kan aanmaken, ritten kan opvragen, factuurinfo kan geven en voorkeuren kan beheren. De assistent gebruikt Lovable AI (Gemini) met tool-calling om gestructureerde acties uit te voeren.

## Architectuur

De AI-assistent werkt als een "command center" in het dashboard: de gebruiker typt of spreekt een verzoek, de AI parseert de intentie en voert acties uit via backend-functies.

```text
+------------------+       +---------------------+       +-------------------+
| Business Chat UI | ----> | Edge Function       | ----> | Lovable AI Gateway|
| (BusinessAI      |       | (business-ai-chat)  |       | (Gemini 3 Flash)  |
|  AssistantPanel)  | <---- |                     | <---- |                   |
+------------------+       +-----+---------------+       +-------------------+
                                  |
                      +-----------+-----------+
                      |                       |
              +-------v-------+     +---------v---------+
              | Supabase DB   |     | Existing Edge     |
              | (rides,       |     | Functions         |
              |  invoices,    |     | (create-business- |
              |  preferences) |     |  ride, etc.)      |
              +---------------+     +-------------------+
```

## Wat de AI kan doen

### Fase 1 (deze implementatie)

- **Ritten boeken**: Stadsrit, Luchthaven, Per Uur, Complex -- via tool-calling
- **Ritten opvragen**: "Welke ritten heb ik deze week?" / "Hoeveel ritten zijn er deze maand?"
- **Factuurinfo**: "Wat is mijn lopende maandbedrag?" / "Hoeveel openstaande facturen?"
- **Voorkeuren**: "Stel mijn voorkeur in op stilte" / "Voeg kantoor toe als favoriete locatie"
- **Contextueel**: Kent de ingelogde gebruiker, rol (manager/rider), bedrijfsnaam

### Toekomstige uitbreidingen

- Spraakinteractie, Slack/Teams-integratie, vluchtvertragingswaarschuwingen, analytics-vragen

## Technische aanpak

### 1. Edge Function: `business-ai-chat`

De kern van de assistent. Deze functie:

- Ontvangt berichten van de gebruiker
- Haalt context op (gebruikersprofiel, recente ritten, bedrijfsinfo)
- Stuurt het gesprek naar Lovable AI met tool-definities
- Voert tool-calls uit (boeking aanmaken, ritten opvragen, etc.)
- Retourneert het antwoord als SSE-stream

**Tools die de AI kan aanroepen:**

1. `book_ride` -- Maakt een rit aan via dezelfde logica als `create-business-ride`
2. `list_rides` -- Haalt ritten op met filters (status, datum, type)
3. `get_invoice_summary` -- Geeft lopend maandbedrag en openstaande facturen
4. `update_preferences` -- Wijzigt muziek-/communicatievoorkeuren
5. `get_available_airports` -- Lijst van beschikbare luchthaventarieven
6. `confirm_action` -- Vraagt expliciet bevestiging voor acties met financiele gevolgen

**Systeem-prompt bevat:**

- Uitleg over FRADES als zakelijke chauffeursdienst
- Beschikbare rittypen en prijsstructuur
- Regels (altijd bevestigen voor boeking, minimumtarief EUR 80, etc.)
- Gebruikerscontext (naam, bedrijf, rol)

### 2. Frontend: `BusinessAIAssistant` component

- AI-browser interface. Huidige dashboard is visuele ondersteuning.
- Uitklapbaar chatpaneel met berichtengeschiedenis
- Streaming token-weergave (SSE)
- Markdown-rendering voor AI-antwoorden
- Bevestigingskaarten voor boekingen (visuele samenvatting voordat boeking wordt uitgevoerd)
- Suggestieknoppen voor veelgebruikte acties

### 3. Database

- Nieuwe tabel `ai_chat_sessions` om gespreksgeschiedenis op te slaan (optioneel, voor context tussen sessies)
- Geen schema-wijzigingen voor bestaande tabellen nodig -- de AI gebruikt bestaande tabellen en edge functions

### 4. Beveiliging

- Edge function valideert JWT-token van de ingelogde gebruiker
- AI kan alleen acties uitvoeren namens de ingelogde gebruiker
- Boekingen gaan via dezelfde autorisatielogica als de bestaande `create-business-ride` functie
- Riders kunnen alleen hun eigen ritten zien; managers zien alles van het bedrijf
- Alle tool-calls worden server-side uitgevoerd (nooit client-side)

## Bestanden die worden aangemaakt/gewijzigd

### Nieuwe bestanden

1. `**supabase/functions/business-ai-chat/index.ts**` -- Edge function met tool-calling, context-ophalen, en streaming
2. `**src/components/business/BusinessAIAssistant.tsx**` -- Floating chat UI met streaming, markdown, en bevestigingskaarten
3. `**src/components/business/AIConfirmationCard.tsx**` -- Visuele bevestigingskaart voor boekingsacties

### Gewijzigde bestanden

4. `**src/components/business/BusinessLayout.tsx**` -- Toevoegen van `<BusinessAIAssistant />` component
5. `**supabase/config.toml**` -- Registratie van `business-ai-chat` functie

## Gebruikerservaring

### Voorbeeld conversatie

**Gebruiker:** "Boek een luchthavenrit voor maandag om 09:00 voor 3 personen naar Brussels Airport"

**AI:** (roept `get_available_airports` tool aan, vindt Brussels Airport config)
**AI:** (toont bevestigingskaart)

> **Luchthavenrit bevestigen**
>
> - Datum: maandag 24 feb, 09:00
> - Richting: Naar Brussels Airport
> - Passagiers: 3
> - Geschatte prijs: EUR 175
> - Facturatie: Maandfactuur
>
> [Bevestigen] [Annuleren]

**Gebruiker:** klikt "Bevestigen"

**AI:** "Uw luchthavenrit naar Brussels Airport op maandag 24 februari om 09:00 is geboekt voor 3 passagiers. De rit wordt gefactureerd op uw maandfactuur. Prijs: EUR 175."

### Voorbeeld analytics-vraag

**Gebruiker:** "Hoeveel ritten hebben we deze maand geboekt?"

**AI:** (roept `list_rides` aan met maandfilter)
**AI:** "Deze maand zijn er 12 ritten geboekt voor een totaalbedrag van EUR 2.340. Verdeling: 5 stadsritten, 4 luchthavenritten, 2 per-uur boekingen en 1 complexe rit."

## Technische details

### Tool-calling formaat (Lovable AI / OpenAI-compatibel)

```json
{
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "book_ride",
        "description": "Boek een zakelijke rit. Vraag ALTIJD bevestiging voordat je boekt.",
        "parameters": {
          "type": "object",
          "properties": {
            "ride_type": { "type": "string", "enum": ["standard", "airport", "hourly", "complex"] },
            "pickup_location": { "type": "string" },
            "dropoff_location": { "type": "string" },
            "pickup_date": { "type": "string", "description": "ISO date" },
            "pickup_time": { "type": "string", "description": "HH:MM" },
            "passengers": { "type": "number" },
            "flight_number": { "type": "string" },
            "airport_direction": { "type": "string", "enum": ["to", "from"] },
            "hourly_hours": { "type": "number" },
            "notes": { "type": "string" }
          },
          "required": ["ride_type", "pickup_location", "pickup_date", "pickup_time"]
        }
      }
    },
    {
      "type": "function",
      "function": {
        "name": "list_rides",
        "description": "Haal ritten op met optionele filters",
        "parameters": {
          "type": "object",
          "properties": {
            "status": { "type": "string", "enum": ["pending", "accepted", "in_progress", "completed", "cancelled"] },
            "from_date": { "type": "string" },
            "to_date": { "type": "string" },
            "limit": { "type": "number" }
          }
        }
      }
    },
    {
      "type": "function",
      "function": {
        "name": "get_invoice_summary",
        "description": "Geeft het lopende maandbedrag en factuuroverzicht"
      }
    }
  ]
}
```

### Streaming implementatie

De edge function streamt het AI-antwoord direct door naar de client als SSE. Bij tool-calls pauzeert de stream, voert de tool uit server-side, en hervat met het resultaat. De client ziet dit als een vloeiend gesprek.

### Config.toml update

```toml
[functions.business-ai-chat]
verify_jwt = false
```

(JWT wordt handmatig gevalideerd in de functie voor flexibiliteit)