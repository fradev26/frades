

## Analyse: Waarom de score van 70 naar 21 is gezakt

Het kernprobleem is dat we alle hreflang tags hebben laten wijzen naar **dezelfde URL** voor alle talen. Ahrefs ziet nu:

- **"Page referenced for more than one language in hreflang"** — dezelfde URL (`https://frades.be/about`) wordt geclaimd als zowel `nl`, `en`, `fr` als `de`. Dit is een fout: elke hreflang moet naar een **unieke URL per taal** wijzen.
- Dit veroorzaakt errors op vrijwel elke pagina → Health Score 21.

### De juiste aanpak

Aangezien dit een SPA is met client-side i18n (geen aparte taal-URLs), zijn er twee opties:

**Optie A — Hreflang volledig verwijderen** (aanbevolen voor SPA's)
Omdat er geen echte taalvarianten bestaan (dezelfde URL serveert alle talen), is hreflang technisch niet van toepassing. Verwijder alle hreflang tags uit sitemap, index.html, en SEOHead.tsx. Behoud alleen `og:locale` voor social sharing. Dit elimineert alle hreflang-gerelateerde errors in één keer.

**Optie B — Taal-specifieke URLs met self-referencing canonicals**
Gebruik `?lang=xx` in hreflang URLs EN maak elke variant self-canonical. Dit vereist dat SEOHead.tsx de canonical aanpast op basis van de actieve taal. Complexer, maar behoudt hreflang-signalen.

### Aanbeveling: Optie A

Voor een SPA zonder server-side rendering is hreflang misleidend — het suggereert aparte taalversies die niet bestaan. Google's eigen documentatie stelt dat hreflang bedoeld is voor pagina's die op **verschillende URLs** beschikbaar zijn. Optie A is eerlijker en lost alle errors op.

### Wijzigingen

1. **`index.html`** — Verwijder de 5 statische hreflang `<link>` tags (regels 57-61)
2. **`src/components/seo/SEOHead.tsx`** — Verwijder de hreflang-generatie (SUPPORTED_LANGS loop, TOURIST_LANGS loop, x-default). Behoud canonical, og:locale, og:locale:alternate
3. **`vite-plugin-sitemap.ts`** — Verwijder `xhtml:link` hreflang entries uit sitemap-generatie. Verwijder `xmlns:xhtml` namespace
4. **`public/sitemap.xml`** — Update statische versie: verwijder alle `xhtml:link` hreflang regels

### Impact
- **"Page referenced for more than one language" (15 errors)** → volledig opgelost
- Geen hreflang = geen hreflang-errors
- `og:locale` + `og:locale:alternate` blijven werken voor social sharing
- `<html lang="xx">` blijft dynamisch werken voor accessibility
- Verwachte Health Score: **90+** (terug naar origineel niveau minus de orphan/content fixes die al gedaan zijn)

