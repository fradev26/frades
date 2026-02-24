
## Fix: Logo verticaal centreren in mobiele business-headers

### Probleem
Het logo is horizontaal gecentreerd met `left-1/2 -translate-x-1/2`, maar niet verticaal gecentreerd in de header. Door `pt-safe` (extra padding bovenaan voor de notch) verschuift het logo visueel naar beneden ten opzichte van het midden.

### Oplossing
Voeg verticale centrering toe aan het logo-element in beide mobiele headers (dashboard en sub-pagina's).

### Wijzigingen

**Bestand: `src/components/business/BusinessLayout.tsx`**

Twee plekken aanpassen waar het logo wordt weergegeven:

1. **Dashboard header** (regel 132): Voeg `top-1/2 -translate-y-1/2` toe en vervang `-translate-x-1/2` door de gecombineerde transform
   - Voor: `className="absolute left-1/2 -translate-x-1/2"`
   - Na: `className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"`

2. **Sub-pagina header** (regel 157): Dezelfde wijziging
   - Voor: `className="absolute left-1/2 -translate-x-1/2"`
   - Na: `className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"`

Dit zorgt ervoor dat het logo zowel horizontaal als verticaal in het midden van de header staat, ongeacht de extra `pt-safe` padding.
