

# Plan: Creatieve Achtergrond voor Hero Sectie

## Huidige Situatie

De hero sectie met het boekingsformulier heeft momenteel een simpele lichtgrijze achtergrond (`bg-secondary/30`). Dit is functioneel maar visueel niet opvallend.

## Creatieve Oplossing: Animated Gradient Mesh met Decoratieve Elementen

Ik stel een subtiele maar moderne achtergrond voor die bestaat uit:

1. **Animated Gradient Blobs** - Zachte, langzaam bewegende kleurvlekken die een "mesh gradient" effect creeren
2. **Decoratieve Route-lijn** - Een subtiele gestippelde lijn die van ophaallocatie naar bestemming loopt (past bij het taxi-thema)
3. **Floating Icons** - Subtiele taxi-gerelateerde iconen (auto, locatie-pin, route) die langzaam zweven

Dit geeft een moderne, professionele uitstraling zonder af te leiden van het boekingsformulier.

---

## Visueel Concept

```text
+----------------------------------------------------------+
|                    [Header]                               |
+----------------------------------------------------------+
|                                                           |
|    .-~~~-.        "Your ride, done right."    .-~~~-.    |
|  (  blob  )                                  ( blob  )    |
|    `-___-'      +-------------------+         `-___-'     |
|                 |                   |                     |
|   o - - - - - - | Booking Wizard    | - - - - - - o      |
|  [A]            |                   |            [B]      |
|                 +-------------------+                     |
|    .-~~~-.                                .-~~~-.        |
|   (  blob )    WhatsApp CTA Button       ( blob )        |
|    `-___-'                                `-___-'         |
+----------------------------------------------------------+
```

---

## Technische Implementatie

### Stap 1: CSS Animaties Toevoegen (`src/index.css`)

Nieuwe keyframe animaties voor de bewegende gradient blobs:
- `blob-float` - langzame verticale beweging
- `blob-morph` - subtiele vormverandering
- Gradient mesh achtergrond met meerdere lagen

### Stap 2: Hero Sectie Updaten (`src/pages/Index.tsx`)

Vervang de simpele `bg-secondary/30` met:
- Meerdere gradient blob elementen (absolute positioned)
- Decoratieve route-lijn met locatie markers
- Blur en opacity effecten voor subtiliteit

### Stap 3: Bestandswijzigingen

| Bestand | Wijziging |
|---------|-----------|
| `src/index.css` | Nieuwe animaties en gradient mesh classes |
| `src/pages/Index.tsx` | Decoratieve elementen in hero sectie |

---

## Design Principes

- **Subtiel**: Animaties zijn traag (10-15 seconden per cyclus) zodat ze niet afleiden
- **On-brand**: Kleuren zijn gebaseerd op de bestaande accent kleur (blauw) en success kleur (groen)
- **Performance**: Alleen CSS animaties, geen JavaScript overhead
- **Responsive**: Blobs worden op mobile kleiner/minder zichtbaar
- **Toegankelijk**: Respecteert `prefers-reduced-motion` voor gebruikers die beweging willen minimaliseren

---

## Verwacht Resultaat

Een moderne, levendige hero sectie die:
- Direct de aandacht trekt zonder overweldigend te zijn
- Past bij een premium taxidienst
- Het boekingsformulier als focuspunt behoudt
- Een professionele eerste indruk maakt

