

## Navigatie doorverwijzen naar Waze

### Wijziging

**`src/lib/utils.ts` — `openNavigationApp` functie**

Vervang de Apple Maps / Google Maps logica door een universele Waze deep link. Waze werkt op zowel iOS als Android via dezelfde URL:

```
https://waze.com/ul?q={address}&navigate=yes
```

- `navigate=yes` start direct de navigatie
- Werkt op alle platformen: opent de Waze app als geïnstalleerd, anders de Waze webversie
- De `includeOrigin` parameter wordt niet meer nodig maar blijft in de signature voor backwards compatibility

### Bestand

- **Wijzigen**: `src/lib/utils.ts`

