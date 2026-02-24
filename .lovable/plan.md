

## Fix: Iconen verticaal uitlijnen met logo in mobiele headers

### Probleem
Het logo staat nu correct gecentreerd via `absolute top-1/2 left-1/2 -translate`, maar de iconen (hamburgermenu, bel, reset) worden gepositioneerd door flexbox binnen de header die `pt-safe` padding heeft. Hierdoor zitten de iconen lager dan het logo, omdat ze de safe-area padding meenemen terwijl het logo absoluut gecentreerd is over de volledige header inclusief safe-area.

### Oplossing
Splits de header in twee lagen:
1. Een buitenste wrapper die alleen `pt-safe` en de achtergrondkleur/border bevat
2. Een binnenste container (`relative flex items-center justify-between`) waar zowel het logo als de iconen in dezelfde ruimte zitten

### Wijzigingen

**Bestand: `src/components/business/BusinessLayout.tsx`**

**Dashboard header (regel 130):**

Van:
```html
<header className="relative flex items-center justify-between px-4 py-3 border-b border-border bg-background shrink-0 pt-safe overflow-hidden">
  {mobileMenuSheet}
  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
    <img ... />
  </div>
  <div className="flex items-center gap-1">...</div>
</header>
```

Naar:
```html
<header className="border-b border-border bg-background shrink-0 pt-safe overflow-hidden">
  <div className="relative flex items-center justify-between px-4 py-3">
    {mobileMenuSheet}
    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
      <img ... />
    </div>
    <div className="flex items-center gap-1">...</div>
  </div>
</header>
```

**Sub-pagina header (regel 155):** Dezelfde structuurwijziging toepassen.

Dit zorgt ervoor dat `pt-safe` alleen boven de content-laag zit, en alle elementen (logo, iconen) zich in dezelfde `relative` container bevinden en dus op dezelfde hoogte staan.
