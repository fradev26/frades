

## Plan: BusinessLanding herschrijven met FradeX AI als hoofdverkoopargument

### Probleem
De huidige landingspagina focust op generieke voordelen (facturatie, tarieven, support). De AI-assistent FradeX — het unieke onderscheidende punt — wordt nergens vermeld. Het dashboard-screenshot is het enige visuele element.

### Nieuwe pagina-indeling

```text
Huidige structuur:              Nieuwe structuur:
──────────────                  ──────────────
Hero (tekst)                    Hero (tekst + AI focus)
Dashboard screenshot            Split: AI chat mockup + Dashboard preview
Benefits (6 kaarten)            FradeX feature sectie (AI specifiek)
How it works (3 stappen)        Benefits (6 kaarten, 2 AI-gerelateerd)
CTA                             How it works (3 stappen, stap 1 = AI)
                                CTA
```

### Sectie-details

**1. Hero** — Copy aanpassen: hoofdboodschap wordt "Boek via AI, beheer via dashboard"
- Titel: "Uw AI-gestuurde zakelijke chauffeurservice"
- Subtitel: vermeldt FradeX als persoonlijke assistent + vaste tarieven + facturatie

**2. Split preview sectie** — Twee kolommen (md:grid-cols-2):
- Links: FradeX AI chat mockup (gestileerde chatbubbels met voorbeeldgesprek: "Boek morgen 9u een rit naar Zaventem" → "Bevestigd, factuur eind maand")
- Rechts: Dashboard screenshot (bestaande afbeelding)
- Elk met eigen kop en korte beschrijving

**3. FradeX feature sectie** — 3 kaarten specifiek over AI:
- "Boek in natuurlijke taal" — typ wat je nodig hebt
- "Slimme suggesties" — FradeX onthoudt voorkeuren
- "Alles via chat" — boeken, annuleren, status, facturen

**4. Benefits** — 6 kaarten behouden, maar benefit4 ("Online boeken in 30 sec") wordt AI-gericht ("Boek via FradeX in één zin") en benefit5 ("Volledige ritgeschiedenis") wordt "Overzicht & AI in één dashboard"

**5. How it works** — Stap 1 wijzigt van "Account aanmaken" naar "Vraag FradeX", stap 2 blijft "Rit boeken", stap 3 blijft "Factuur ontvangen"

**6. CTA** — Copy aanpassen naar AI-boodschap

### Bestanden die wijzigen

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/business/BusinessLanding.tsx` | Split preview sectie, FradeX feature sectie toevoegen, chat mockup component |
| `src/i18n/locales/nl/business.json` | Landing keys aanpassen + nieuwe keys voor AI sectie |
| `src/i18n/locales/en/business.json` | Idem EN |
| `src/i18n/locales/fr/business.json` | Idem FR |
| `src/i18n/locales/de/business.json` | Idem DE |

### Wat niet wijzigt
- Routing, auth guards, redirect logica
- Dashboard preview screenshot asset
- BenefitCard en Step sub-components (hergebruikt)
- Footer, Header, SEOHead

