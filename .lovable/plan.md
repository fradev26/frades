

## Plan: Overige Ahrefs Errors Oplossen

### Analyse van de 5 overgebleven issues

| Issue | Aantal | Oorzaak |
|-------|--------|---------|
| **Non-canonical page in sitemap** | 12 | Sitemap hreflang URLs bevatten `?lang=xx` — dit zijn non-canonical URLs (canonical wijst naar basis-URL zonder query) |
| **Hreflang to non-canonical** | 1 | Zelfde probleem: hreflang verwijst naar `?lang=xx` varianten die non-canonical zijn |
| **Canonical URL has no incoming internal links** | 1 | Waarschijnlijk een pagina die alleen via hreflang wordt gevonden maar niet intern gelinkt is |
| **Slow page** | 1 | Performance issue — nader te onderzoeken |
| **Indexable page became non-indexable** | 64 | **Verwacht resultaat** van vorige fix — de 64 `?lang=xx` pagina's zijn nu correct non-indexable via canonical. Dit is geen probleem. |

### Kernprobleem

De sitemap (`vite-plugin-sitemap.ts` en `public/sitemap.xml`) genereert hreflang links met `?lang=xx` query parameters:

```text
<xhtml:link hreflang="nl" href="https://frades.be/about?lang=nl"/>
```

Maar de canonical tag op die pagina's wijst naar `https://frades.be/about` (zonder query). Ahrefs ziet dit als inconsistentie: "je linkt naar non-canonical URLs in de sitemap."

Tegelijk doet `SEOHead.tsx` hetzelfde in de HTML — hreflang tags wijzen naar `?lang=xx`.

### Oplossing

**Verwijder `?lang=xx` uit alle hreflang URLs.** Aangezien het een SPA is die dezelfde content serveert op dezelfde URL (taal wordt client-side bepaald), moeten alle hreflangs naar dezelfde canonical URL wijzen. Dit is correct voor een SPA met client-side i18n.

### Bestanden die gewijzigd worden

1. **`vite-plugin-sitemap.ts`** — Hreflang URLs genereren zonder `?lang=xx`, alle talen wijzen naar dezelfde basis-URL
2. **`public/sitemap.xml`** — Wordt automatisch gegenereerd bij build, maar update de statische versie ook
3. **`index.html`** — Statische hreflang fallback tags: verwijder `?lang=xx` uit href attributen
4. **`src/components/seo/SEOHead.tsx`** — Dynamische hreflang tags: verwijder `?lang=xx` uit gegenereerde links

### Details per bestand

**`vite-plugin-sitemap.ts`** (regel 32-35):
- Wijzig hreflang href van `${DOMAIN}${path}?lang=${lang}` naar `${DOMAIN}${path}`
- Alle 4 taalvarianten wijzen naar dezelfde canonical URL

**`index.html`** (regel 57-61):
- Wijzig `href="https://frades.be/?lang=nl"` → `href="https://frades.be/"`
- Idem voor en, fr, de

**`src/components/seo/SEOHead.tsx`** (regel 92-97):
- Wijzig hreflang href van `` `${BASE_URL}${path}?lang=${lang}` `` → `` `${BASE_URL}${path}` ``
- Idem voor tourist languages (regel ~103)

**`public/sitemap.xml`**:
- Update alle hreflang hrefs: verwijder `?lang=xx` query parameters

### Impact
- **Non-canonical page in sitemap (12)** → opgelost
- **Hreflang to non-canonical (1)** → opgelost
- **Canonical URL has no incoming internal links (1)** → waarschijnlijk opgelost door consistente hreflang
- **Indexable became non-indexable (64)** → verdwijnt na volgende crawl (expected)
- **Slow page (1)** → vereist apart performance-onderzoek
- Verwacht: **0 errors**, Health Score **95+**

