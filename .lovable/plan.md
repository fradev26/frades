

## Plan: Status weergave fixen + Chat-knop voor chauffeurs

### Probleem 1: Status wordt als code weergegeven
De header toont "On_ride" als ruwe tekst omdat:
- In de header wordt `t('status.on_ride')` opgezocht, maar in de i18n JSON staat de key als `onRide` (camelCase)
- Het `driver.json` bestand bevat twee keer een `"status"` object, waardoor het tweede het eerste overschrijft. Hierdoor gaat de key `cannotChange` verloren en toont de DriverStatusToggle "status.cannotChange" als tekst

**Oplossing:**
1. De dubbele `status`-objecten in `nl/driver.json` (en `en`, `fr`, `de`) samenvoegen tot een enkel object met alle keys
2. Een `on_ride` key toevoegen (of de header code aanpassen om `onRide` te gebruiken)
3. De `cannotChange` key terugzetten

### Probleem 2: Chat-knop met gesprekkenlijst
Momenteel is de chat alleen beschikbaar bij de actieve rit. Chauffeurs willen ook eerdere gesprekken terugvinden.

**Oplossing:**
1. Een chat-icoon (MessageCircle) toevoegen in de **header** van de chauffeurspagina (rechtsboven)
2. Een nieuw component `DriverChatsSheet` bouwen dat een lijst toont van alle ritten waarvoor berichten bestaan
3. Bij klikken op een gesprek opent het bestaande `ChatPanel`

### Technische stappen

1. **Fix `src/i18n/locales/nl/driver.json`** (en de andere talen)
   - Samenvoegen van de twee `status`-blokken
   - Key `on_ride` toevoegen: "Onderweg"
   - `cannotChange` key herstellen

2. **Fix `src/pages/Chauffeur.tsx` header**
   - Status-tekst aanpassen zodat het de juiste i18n key gebruikt (mapping van `on_ride` naar `onRide`, of een nieuwe `on_ride` key)

3. **Nieuw component: `src/components/driver/DriverChatsSheet.tsx`**
   - Sheet/drawer die opent vanuit de header
   - Lijst van ritten met recente berichten (query op `ride_messages` gegroepeerd per `ride_id`)
   - Ongelezen-teller per gesprek
   - Bij selectie opent het ChatPanel voor die specifieke rit

4. **Update `src/pages/Chauffeur.tsx`**
   - Chat-icoon met badge toevoegen in de header (rechtsboven, naast het kenteken)
   - DriverChatsSheet integreren

5. **Nieuw hook: uitbreiding of nieuw query in `useRideMessages.ts`**
   - Een query toevoegen die alle gesprekken van de chauffeur ophaalt (distinct ride_id's met laatste bericht en ongelezen count)

