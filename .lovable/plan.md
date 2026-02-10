

# Open Graph Tags Verbeteren

## Huidige situatie

De basis Open Graph tags zijn al aanwezig in `SEOHead.tsx` (og:title, og:description, og:url, og:image, og:type, og:site_name) en Twitter tags (twitter:title, twitter:description, twitter:image). Er ontbreken echter enkele belangrijke tags.

## Wat wordt toegevoegd

### In `SEOHead.tsx`
- **`og:locale`** - Dynamisch op basis van actieve taal (bijv. `nl_BE`, `en_US`, `fr_BE`, `de_DE`)
- **`og:locale:alternate`** - Voor alle ondersteunde talen, zodat social platforms weten dat er meerdere versies zijn
- **`twitter:card`** - Ontbreekt momenteel in de dynamische component (staat alleen statisch in `index.html`), wordt `summary_large_image`
- **`og:image:width`** en **`og:image:height`** - Afmetingen van de OG-afbeelding voor betere rendering op social media
- **`og:image:alt`** - Alt-tekst voor de OG-afbeelding (toegankelijkheid + SEO)

### Technische details

Bestand: `src/components/seo/SEOHead.tsx`

Toevoegingen in de `useEffect`:

```typescript
// Locale mapping
const LOCALE_MAP: Record<string, string> = {
  nl: "nl_BE", en: "en_US", fr: "fr_BE", de: "de_DE"
};

// og:locale (current language)
setMeta("property", "og:locale", LOCALE_MAP[i18n.language] || "nl_BE");

// og:locale:alternate (other supported languages)
SUPPORTED_LANGS
  .filter(lang => lang !== i18n.language)
  .forEach(lang => {
    // Create alternate locale meta tags
  });

// twitter:card
setMeta("name", "twitter:card", "summary_large_image");

// og:image dimensions + alt
setMeta("property", "og:image:width", "1200");
setMeta("property", "og:image:height", "630");
setMeta("property", "og:image:alt", "FRADES - Professional chauffeur service in Belgium");
```

Cleanup van `og:locale:alternate` tags wordt toegevoegd aan de return-functie van de `useEffect`.

Enkel 1 bestand wordt aangepast: `src/components/seo/SEOHead.tsx`.

