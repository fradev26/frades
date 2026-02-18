
## Herwerk Private Chauffeur Pagina

De pagina wordt volledig vernieuwd om de twee opties (met voertuig en eigen voertuig) duidelijk te communiceren, inclusief de nieuwe mogelijkheid om vanaf 1 uur te boeken.

### Nieuwe pagina-opbouw

**1. Hero Sectie**
- Titel: "Privé Chauffeur"
- Ondertitel die de flexibiliteit benadrukt: boek per uur, met of zonder voertuig

**2. Twee opties naast elkaar (pricing cards)**
Twee kaarten die de keuze duidelijk maken:

- **Met onze wagen** -- vanaf EUR 150/uur
  - Premium voertuig inbegrepen
  - WiFi aan boord
  - Water inbegrepen
  - Minimum 1 uur

- **Met je eigen wagen** -- vanaf EUR 45/uur
  - Enkel een professionele chauffeur
  - Jij kiest het voertuig
  - Ideaal voor langere ritten in eigen comfort
  - Minimum 1 uur

Elke kaart met een "Boek nu" knop die naar de homepage (booking wizard) linkt.

**3. Features sectie (4 kolommen)**
- Flexibele uren (boek vanaf 1 uur)
- Meerdere bestemmingen (geen extra wachttijdkosten)
- Ervaren chauffeurs
- Transparante prijzen

**4. CTA sectie**
- Afsluitende call-to-action met boekknop

### Technische details

**Bestanden die worden aangepast:**

1. **`src/pages/services/PrivateChauffeur.tsx`** -- Volledige herwerking:
   - Toevoegen van twee pricing-kaarten met de twee opties
   - Gebruiken van de `own-vehicle.png` afbeelding voor de "eigen wagen" kaart
   - Aangepaste features die de nieuwe mogelijkheden benadrukken (1-uur minimum, eigen voertuig optie)
   - Behoud van bestaande SEO-configuratie en layout-patronen (Header/Footer)

2. **i18n bestanden** -- Geen wijzigingen nodig; de pagina gebruikt momenteel hardcoded Engelse tekst (zoals de andere servicepagina's). Dit blijft consistent.
