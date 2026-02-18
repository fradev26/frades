

## Routing en Navigatie Optimalisatie

Na het bekijken van de huidige situatie op desktop en mobiel zijn er meerdere problemen en verbeterpunten gevonden.

---

### Gevonden problemen

**1. Dode link: `/services` bestaat niet**
De header linkt voor gasten naar `/services`, maar die route bestaat niet -- dit leidt naar een 404-pagina.

**2. Mobiele bottom nav is te vol voor ingelogde klanten**
5 items (Home, Wallet, Activiteit, Account, Voorkeuren) -- "Voorkeuren" valt half buiten beeld. Voorkeuren kan beter onder Account vallen.

**3. Geen toegang tot bedrijfspagina's vanuit navigatie**
Over ons, Contact, Services-pagina's zijn op mobiel en desktop alleen bereikbaar via de footer. Gasten noch ingelogde gebruikers kunnen ze vinden in de hoofdnavigatie.

**4. Desktop gastnavigatie te mager**
Enkel "Services" (kapotte link) en "FAQ" -- geen toegang tot About of Contact.

**5. 404-pagina niet vertaald en zonder branding**
Geen FRADES logo, geen vertaling, geen nuttige navigatie-opties.

---

### Oplossingsplan

#### Stap 1: Header navigatie verbeteren (desktop)

**Gasten (niet ingelogd):**
- "Services" link verwijderen (of vervangen door dropdown met de 4 service-pagina's)
- Toevoegen: "Over ons", "Contact", "FAQ" als directe links
- Resultaat: `Over ons | Services (dropdown) | Contact | FAQ | [Taal] | [Inloggen]`

**Ingelogde klanten:**
- "Boek een rit" behouden (als niet op homepage)
- Toevoegen: "Services" dropdown (met 4 subpagina's)
- Avatar popover behouden voor portal-links

**Admin/Chauffeur:**
- Geen wijziging nodig -- werkt goed

#### Stap 2: Mobiele bottom nav optimaliseren

**Gasten (3 items -- goed, kleine aanpassing):**
- `Boek een rit | FAQ | Inloggen` -- behouden, werkt prima

**Ingelogde klanten (van 5 naar 4 items):**
- `Home | Activiteit | Wallet | Account`
- "Voorkeuren" verplaatsen naar de Account-pagina (als tab of link)
- Dit voorkomt overvolle nav en is logischer (voorkeuren zijn onderdeel van je account)

#### Stap 3: Services dropdown op desktop

In plaats van linken naar een niet-bestaande `/services` route, een compacte dropdown in de header met:
- Luchthaventransfers
- Prive Chauffeur
- Horeca en Events
- Mobiele App

Dit voorkomt de noodzaak om een aparte `/services` overzichtspagina te bouwen.

#### Stap 4: 404-pagina verbeteren

- FRADES logo en Header/Footer toevoegen
- Vertaling via i18n (4 talen)
- Nuttige links: "Ga naar home" en "Boek een rit"

---

### Technische details

| Bestand | Actie |
|---|---|
| `src/components/layout/Header.tsx` | Services dropdown voor gasten en ingelogde gebruikers; extra links (Over ons, Contact, FAQ) voor gasten |
| `src/components/layout/MobileBottomNav.tsx` | Ingelogde nav van 5 naar 4 items; "Voorkeuren" verwijderen |
| `src/pages/portal/Account.tsx` | Link naar Voorkeuren toevoegen (zodat het bereikbaar blijft) |
| `src/pages/NotFound.tsx` | Header/Footer, vertaling, betere navigatie |
| `src/i18n/locales/*/navigation.json` | Eventuele nieuwe vertaalkeys voor 404-pagina |

Geen database-wijzigingen nodig. Puur frontend-optimalisatie.

