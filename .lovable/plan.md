

## Chauffeurs Voorstellen -- "Maak kennis met onze chauffeurs"

Een nieuwe sectie die jullie 2 chauffeurs voorstelt aan klanten, met profielfoto, korte bio en LinkedIn-link. Clean en sober, passend bij het bestaande design.

---

### Waar?

De sectie wordt toegevoegd aan de **About-pagina** (`/about`), tussen de "Story" en "Core Values" secties. Dit is de logische plek waar klanten meer willen weten over het team.

### Design

Twee kaarten naast elkaar (op mobiel gestapeld), per chauffeur:
- Ronde profielfoto (via Supabase Storage of externe URL)
- Naam
- Korte beschrijving (1-2 zinnen)
- LinkedIn-icoon met link
- Minimalistisch, geen achtergrondkleuren op de kaarten -- enkel subtiele border

```text
+---------------------------+   +---------------------------+
|                           |   |                           |
|       [ Profielfoto ]     |   |       [ Profielfoto ]     |
|                           |   |                           |
|       Naam Chauffeur      |   |       Naam Chauffeur      |
|   Korte beschrijving...   |   |   Korte beschrijving...   |
|                           |   |                           |
|        [in] LinkedIn      |   |        [in] LinkedIn      |
+---------------------------+   +---------------------------+
```

### Aanpak

**Stap 1: Profielfoto's opslaan**
- Twee profielfoto's uploaden naar de bestaande `vehicle-images` bucket (of een nieuwe `team-photos` bucket)
- De URL's worden hardcoded in de data-array (geen database-tabel nodig voor 2 chauffeurs)

**Stap 2: i18n -- vertalingen toevoegen**
- Nieuwe keys in `seo.json` (4 talen) onder `aboutPage.team`:
  - `teamTitle`: "Maak kennis met onze chauffeurs" / "Meet our drivers" / etc.
  - Per chauffeur: `name`, `bio`

**Stap 3: About.tsx uitbreiden**
- Nieuwe sectie toevoegen met een `TeamSection` component
- Data-array met 2 chauffeurs (naam, foto-URL, LinkedIn-URL, bio via i18n key)
- Lucide `Linkedin` icoon voor de link
- Responsive grid: `grid-cols-1 md:grid-cols-2`

### Technische details

| Bestand | Actie |
|---|---|
| `src/pages/About.tsx` | Nieuwe team-sectie toevoegen |
| `src/i18n/locales/nl/seo.json` | Team-vertalingen NL |
| `src/i18n/locales/en/seo.json` | Team-vertalingen EN |
| `src/i18n/locales/fr/seo.json` | Team-vertalingen FR |
| `src/i18n/locales/de/seo.json` | Team-vertalingen DE |

De profielfoto's en LinkedIn-URL's worden als props/constanten in de component geplaatst. Jullie leveren de foto's, namen, korte bio's en LinkedIn-links aan -- ik verwerk ze dan in de code.

