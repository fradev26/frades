
# Plan: Juridische Pagina's Bijwerken met Officiële Frades BV Documenten

## Overzicht

De drie bestaande juridische pagina's worden volledig vervangen door de officiële Frades BV documentatie uit de geüploade PDF's.

## Pagina's die worden aangepast

### 1. Algemene Voorwaarden (`src/pages/Terms.tsx`)

**Huidige situatie:** Placeholder tekst met 7 korte secties en foutieve verwijzingen naar "TaxiFlow"

**Nieuwe inhoud:** Complete Algemene Voorwaarden met 12 secties:
- 1. Identiteit van de vervoerder (Frades BV, Eedstraat 42a, BTW BE1022.876.282)
- 2. Toepasselijkheid
- 3. Diensten (taxivervoer, luchthavenvervoer, gereserveerde ritten)
- 4. Totstandkoming van de overeenkomst
- 5. Prijzen en tarieven
- 6. Betaling (contant, Bancontact, online)
- 7. Reserveringen, annuleringen en no-show (inclusief tarieven: €20 late annulering, €30 no-show)
- 8. Uitvoering van de rit
- 9. Verplichtingen van de klant
- 10. Aansprakelijkheid
- 11. Klachten (taxi@frades.be)
- 12. Toepasselijk recht en bevoegde rechtbank

---

### 2. Privacyverklaring (`src/pages/Privacy.tsx`)

**Huidige situatie:** Beknopte placeholder met foutief e-mailadres (privacy@frades.nl)

**Nieuwe inhoud:** Complete GDPR-conforme Privacyverklaring met 10 secties:
- 1. Wie is verantwoordelijk voor de verwerking? (Frades BV gegevens)
- 2. Welke persoonsgegevens verwerken wij? (klantgegevens + technische gegevens)
- 3. Voor welke doeleinden verwerken wij uw gegevens?
- 4. Rechtsgrond van de verwerking
- 5. Delen van persoonsgegevens met derden
- 6. Bewaartermijnen (7 jaar voor rit- en facturatiegegevens)
- 7. Beveiliging van gegevens
- 8. Uw rechten (inzage, correctie, verwijdering, bezwaar, beperking, intrekking)
- 9. Klachten (verwijzing naar Gegevensbeschermingsautoriteit)
- 10. Wijzigingen

---

### 3. Cookieverklaring (`src/pages/Cookies.tsx`)

**Huidige situatie:** Placeholder met foutief e-mailadres (info@frades.nl)

**Nieuwe inhoud:** Complete Cookieverklaring met 6 secties:
- 1. Wat zijn cookies?
- 2. Wie plaatst cookies? (Frades BV first-party cookies)
- 3. Welke cookies gebruiken wij?
  - 3.1 Functionele cookies (verplicht)
  - 3.2 Analytische cookies (met toestemming, Google Analytics geanonimiseerd)
  - 3.3 Marketing- en trackingcookies (indien van toepassing)
- 4. Cookie-instellingen beheren
- 5. Bewaartermijnen
- 6. Wijzigingen

---

## Footer Verificatie

De huidige footer (`src/components/layout/Footer.tsx`) heeft al de correcte links naar alle drie juridische pagina's:
- `/terms` → Terms & Conditions
- `/cookies` → Cookie Policy
- `/privacy` → Privacy Policy

**Geen wijzigingen nodig aan de footer.**

---

## Technische Details

### Bestandswijzigingen
| Bestand | Actie |
|---------|-------|
| `src/pages/Terms.tsx` | Volledig herschrijven met officiële Algemene Voorwaarden |
| `src/pages/Privacy.tsx` | Volledig herschrijven met officiële Privacyverklaring |
| `src/pages/Cookies.tsx` | Volledig herschrijven met officiële Cookieverklaring |

### Consistente styling
Alle pagina's behouden dezelfde layout-structuur:
- Header + Footer component
- Hero sectie met titel
- Content sectie met `max-w-3xl` container
- Consistent gebruik van `space-y-8` voor secties
- Bullet points als `list-disc list-inside` voor lijsten

### Correcte contactgegevens
- E-mail: taxi@frades.be
- Adres: Eedstraat 42a, 9052 Zwijnaarde
- BTW: BE1022.876.282
