# TAXI FRADES

Project: Simpel Taxiplatform (Uber/Bolt-achtig) Maar voor klein (maar snelgroeiend) taxibedrijf (er zijn dus nog geen volledige realtime kaart toepassingen nodig.

Doel:

* Eenvoudig te gebruiken taxiplatform met 3 onderdelen: Klantenplatform, Chauffeursapp en Admin Dashboard.
* Automatische ritplanning en kalenderbeheer per wagen.
* Geen dubbele boekingen, buffer en reistijd inbegrepen.
* Flexibele prijsstelling en eenvoudige gebruikersinterface.

---

1. **Architectuur**

* Centrale backend (REST/GraphQL API)
* Database voor ritten, wagens, chauffeurs, klantenaccounts, kalenderentries en pricingconfig
* Scheduling engine voor ritplanning en beschikbaarheid

2. **Datamodel**

* Wagen: id, naam/nummerplaat, huidige locatie, status, thuisbasis
* Chauffeur: id, naam, gekoppelde wagen, status, account verplicht, persoonsgegevens, bedrijfsgegevens, ritgeschiedenis
* Rit: id, klant_id, wagen_id, chauffeur_id, pickup/dropoff locatie, start/eindtijd, reistijd van vorige, status, prijs
* KalenderEntry: wagen_id, starttijd, eindtijd, referentie_rit_id
* PricingConfig: basisprijs, prijs per km/min, toeslagen
* KlantPreferences: favoriete locaties, muziekvoorkeur, stille rit optie
* KlantAccount (optioneel): persoonsgegevens, bedrijfsgegevens, verleden en toekomstige ritten
* AdminAccount: account verplicht, persoonsgegevens, bedrijfsgegevens, overzicht ritten

3. **Kalenderlogica**

* Elke wagen heeft exact 1 kalender
* Geen overlap toegestaan
* Berekening van buffer + reistijd
* Backend bepaalt de eerste beschikbare wagen voor een rit
* Ritten blokkeren automatisch tijd in de kalender

4. **Klantenplatform**

* Pickup & drop-off kiezen
* Tijdstip kiezen (nu/later)
* Prijsindicatie
* Bevestigen & betalen
* Ritstatus volgen
* Preferences: favoriete locaties, muziekvoorkeur, stille rit
* Account optioneel: persoonsgegevens, bedrijfsgegevens, verleden en toekomstige ritten

5. **Chauffeursapp**

* Account verplicht: persoonsgegevens, bedrijfsgegevens, verleden en toekomstige ritten
* Ritlijst (chronologisch)
* Navigatieknoppen (Google Maps/Waze)
* Ritstatus: opgehaald, afgerond
* Stille rit indicatie

6. **Admin Dashboard**

* Account verplicht: persoonsgegevens, bedrijfsgegevens, overzicht van ritten
* Kalender per wagen
* Beheer: prijsconfig, wagens, chauffeurs, handmatig ritten toevoegen
* Inzicht: ritgeschiedenis, omzet, bezettingsgraad

7. **Prijsstelling**

* Berekening: prijs = basis + (afstand*per km) + (duur*per min) + toeslagen
* Aanpasbaar via Admin

8. **Technologie (suggestie)**

* Backend: Node.js/NestJS, PostgreSQL, Google Maps API
* Frontend: React/React Native (klanten), React Native/Flutter (chauffeurs), React (Admin)

9. **Diagram van onderdelen**
   +-------------------+     +-------------------+     +-------------------+
   |  Klantenplatform  |     |  Chauffeursapp    |     |  Admin Dashboard  |
   |-------------------|     |-------------------|     |-------------------|
   | - Rit boeken       |     | - Ritlijst         |     | - Kalender per    |
   | - Pickup/drop-off  |     | - Navigatie knoppen|     |   wagen           |
   | - Prijsindicatie   |     | - Ritstatus        |     | - Prijsconfig     |
   | - Preferences      |     | - Stille rit info  |     | - Wagens/Chauffeurs|
   | - Account optioneel|     | - Account verplicht|     | - Account verplicht|
   |   - persoonsgegevens |     |   - persoonsgegevens|     |   - persoonsgegevens|
   |   - bedrijfsgegevens |     |   - bedrijfsgegevens|     |   - bedrijfsgegevens|
   |   - verleden en     |     |   - verleden en    |     |   - overzicht ritten|
   |     toekomstige ritten|     |     toekomstige ritten| |                   |
   +-------------------+     +-------------------+     +-------------------+
   \                       |                        /
   \                      |                       /
   \                     |                      /
   +-------------------------------------------+
   |          Centrale Backend API            |
   | - Database ritten, wagens, chauffeurs    |
   | - Kalenderlogica, beschikbaarheid        |
   | - Pricing engine                         |
   +-------------------------------------------+

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://frades.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fde98a15-c5f7-470b-b9fc-f9f330ebbdb6).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
