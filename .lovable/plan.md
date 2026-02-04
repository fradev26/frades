
# Plan: Luxe Hero Achtergrond met Radiale Gradient

## Overzicht

De huidige grid-achtergrond wordt vervangen door een elegante radiale gradient die een premium, luxueuze uitstraling geeft passend bij een chauffeurservice.

---

## Technische Wijziging

### Bestand: `src/index.css`

De `.hero-pattern` klasse (regels 110-119) wordt vervangen met een verfijnde gradient-compositie:

```css
.hero-pattern {
  background: 
    /* Primaire spotlight - zachte gloed van bovenaf */
    radial-gradient(ellipse 100% 60% at 50% -10%, 
      hsl(0 0% 0% / 0.03) 0%, 
      transparent 60%),
    /* Secundaire gloed links - voor diepte */
    radial-gradient(ellipse 50% 80% at 10% 50%, 
      hsl(0 0% 0% / 0.015) 0%, 
      transparent 50%),
    /* Secundaire gloed rechts - voor balans */
    radial-gradient(ellipse 50% 80% at 90% 50%, 
      hsl(0 0% 0% / 0.015) 0%, 
      transparent 50%),
    /* Subtiele verticale gradient voor elegantie */
    linear-gradient(to bottom, 
      hsl(var(--secondary) / 0.5) 0%, 
      hsl(var(--background)) 100%);
}
```

---

## Luxe Elementen

| Element | Effect |
|---------|--------|
| **Centrale spotlight** | Zachte gloed van bovenaf die aandacht vestigt op de booking wizard |
| **Zijdelingse accenten** | Subtiele diepte-effecten links en rechts voor dimensie |
| **Verticale fade** | Elegante overgang van de hero naar de rest van de pagina |
| **Lage opacity waarden** | Ultra-subtiel effect dat niet afleidt maar wel luxe toevoegt |

---

## Visueel Resultaat

- Premium uitstraling vergelijkbaar met high-end automerken
- Zachte lichtval die de content benadrukt
- Naadloze overgang naar de witte achtergrond
- Geen storende patronen, puur klasse
