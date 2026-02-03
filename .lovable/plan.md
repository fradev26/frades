
# Plan: Consistente FRADES Branding

## Samenvatting
Dit plan vervangt alle TaxiFlow branding door FRADES branding op alle pagina's en metadata. Het FRADES logo (`src/assets/frades-logo.png`) wordt al correct gebruikt in de Header en Footer, maar er zijn nog veel tekstuele verwijzingen naar TaxiFlow die moeten worden aangepast.

---

## Te Wijzigen Bestanden

### 1. Auth Pagina - `src/pages/Auth.tsx`
| Regel | Huidige Tekst | Nieuwe Situatie |
|-------|--------------|-----------------|
| 42-47 | Car icoon + "TaxiFlow" tekst | FRADES logo afbeelding |
| 61 | "© 2024 TaxiFlow" | "© 2026 FRADES" |

### 2. Chauffeur Pagina - `src/pages/Chauffeur.tsx`
| Regel | Huidige Tekst | Nieuwe Situatie |
|-------|--------------|-----------------|
| 94-99 | Car icoon + "TaxiFlow" tekst | FRADES logo afbeelding |

### 3. Over Ons - `src/pages/About.tsx`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 25 | "Over TaxiFlow" | "Over FRADES" |
| 41 | "TaxiFlow is opgericht..." | "FRADES is opgericht..." |
| 81 | "Ervaar het TaxiFlow verschil" | "Ervaar het FRADES verschil" |

### 4. Privacy Beleid - `src/pages/Privacy.tsx`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 32 | "TaxiFlow hecht grote waarde..." | "FRADES hecht grote waarde..." |
| 94 | "privacy@taxiflow.nl" | "privacy@frades.nl" |

### 5. Algemene Voorwaarden - `src/pages/Terms.tsx`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 32 | "...diensten van TaxiFlow" | "...diensten van FRADES" |
| 41 | "...bevestiging van TaxiFlow" | "...bevestiging van FRADES" |

### 6. Cookie Beleid - `src/pages/Cookies.tsx`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 78 | "info@taxiflow.nl" | "info@frades.nl" |

### 7. Vacatures - `src/pages/Jobs.tsx`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 33 | "Werken bij TaxiFlow" | "Werken bij FRADES" |

### 8. Contact - `src/pages/Contact.tsx`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 25 | "info@taxiflow.nl" | "info@frades.nl" |

### 9. Horeca & Events - `src/pages/services/HorecaEvents.tsx`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 123, 127 | "taxi@taxiflow.nl" | "events@frades.nl" |

### 10. HTML Metadata - `index.html`
| Regel | Huidige Tekst | Nieuwe Tekst |
|-------|--------------|--------------|
| 7 | "Lovable App" | "FRADES - Your ride, done right" |
| 8 | "Lovable Generated Project" | "Professional chauffeur service" |
| 12 | "Lovable App" | "FRADES - Your ride, done right" |
| 13 | "Lovable Generated Project" | "Professional chauffeur service" |

---

## Visuele Wijzigingen

### Auth Pagina Header (voor/na)

**Huidige situatie:**
```text
[Car Icon] Taxi Flow
```

**Nieuwe situatie:**
```text
[FRADES Logo Image]
```

### Chauffeur Pagina Header (voor/na)

**Huidige situatie:**
```text
[Car Icon]  TaxiFlow
            Chauffeur
```

**Nieuwe situatie:**
```text
[FRADES Logo]  Chauffeur Portal
```

---

## E-mail Adressen Update

| Oud | Nieuw |
|-----|-------|
| info@taxiflow.nl | info@frades.nl |
| privacy@taxiflow.nl | privacy@frades.nl |
| taxi@taxiflow.nl | events@frades.nl |

---

## Technische Implementatie

### Wijzigingen per Bestand

**Auth.tsx:**
- Import FRADES logo
- Vervang Car icon + tekst met logo image
- Update copyright jaar en naam

**Chauffeur.tsx:**
- Import FRADES logo
- Vervang branding sectie met logo
- Behoud "Chauffeur" label

**About.tsx, Privacy.tsx, Terms.tsx, Cookies.tsx, Jobs.tsx:**
- Tekst vervangingen TaxiFlow → FRADES

**Contact.tsx, HorecaEvents.tsx:**
- E-mail adressen bijwerken

**index.html:**
- Document title en meta tags bijwerken

---

## Samenvatting Wijzigingen

| Bestand | Type Wijziging |
|---------|----------------|
| `src/pages/Auth.tsx` | Logo + tekst + copyright |
| `src/pages/Chauffeur.tsx` | Logo + tekst |
| `src/pages/About.tsx` | Tekst (3 plekken) |
| `src/pages/Privacy.tsx` | Tekst + e-mail |
| `src/pages/Terms.tsx` | Tekst (2 plekken) |
| `src/pages/Cookies.tsx` | E-mail |
| `src/pages/Jobs.tsx` | Tekst |
| `src/pages/Contact.tsx` | E-mail |
| `src/pages/services/HorecaEvents.tsx` | E-mail (2 plekken) |
| `index.html` | Meta tags (4 plekken) |

**Totaal: 10 bestanden, ~20 wijzigingen**
