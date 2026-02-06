

# Plan: Verbeteren van Placeholder Teksten

## Overzicht

De applicatie bevat diverse placeholder teksten in formuliervelden die niet passend zijn voor de Belgische context van FRADES. Specifieke problemen:

1. **"ACME Corporation" / "ACME GmbH"** - Generieke bedrijfsnaamvoorbeelden die niet relevant zijn
2. **Stereotiepe namen** - "Jan Jansen", "John Doe", "Jean Dupont", "Max Mustermann"
3. **Verkeerde email domeinen** - ".nl" extensie voor Belgisch bedrijf

## Te wijzigen bestanden

### 1. Internationalisatiebestanden (i18n)

**`src/i18n/locales/nl/auth.json`**
| Veld | Huidig | Nieuw |
|------|--------|-------|
| `fullNamePlaceholder` | "Jan Jansen" | "Uw volledige naam" |
| `companyNamePlaceholder` | "ACME Corporation" | "Uw bedrijfsnaam" |
| `emailPlaceholder` | "jouw@email.nl" | "naam@voorbeeld.be" |

**`src/i18n/locales/en/auth.json`**
| Veld | Huidig | Nieuw |
|------|--------|-------|
| `fullNamePlaceholder` | "John Doe" | "Your full name" |
| `companyNamePlaceholder` | "ACME Corporation" | "Your company name" |

**`src/i18n/locales/fr/auth.json`**
| Veld | Huidig | Nieuw |
|------|--------|-------|
| `fullNamePlaceholder` | "Jean Dupont" | "Votre nom complet" |
| `companyNamePlaceholder` | "ACME Corporation" | "Nom de votre entreprise" |

**`src/i18n/locales/de/auth.json`**
| Veld | Huidig | Nieuw |
|------|--------|-------|
| `fullNamePlaceholder` | "Max Mustermann" | "Ihr vollständiger Name" |
| `companyNamePlaceholder` | "ACME GmbH" | "Ihr Firmenname" |

**`src/i18n/locales/nl/booking.json`**
| Veld | Huidig | Nieuw |
|------|--------|-------|
| `emailPlaceholder` | "jouw@email.nl" | "naam@voorbeeld.be" |

---

### 2. Portal Account Pagina

**`src/pages/portal/Account.tsx`**
| Regel | Huidig | Nieuw |
|-------|--------|-------|
| 320 | `placeholder="John"` | `placeholder="Voornaam"` |
| 329 | `placeholder="Doe"` | `placeholder="Achternaam"` |
| 405 | `placeholder="ACME Corporation"` | `placeholder="Uw bedrijfsnaam"` |

---

### 3. Admin - Chauffeur Dialog

**`src/components/admin/DriverDialog.tsx`**
| Regel | Huidig | Nieuw |
|-------|--------|-------|
| 407 | `placeholder="Jan Jansen"` | `placeholder="Volledige naam"` |
| 420 | `placeholder="jan@example.com"` | `placeholder="naam@voorbeeld.be"` |

---

### 4. Admin - Voertuig Dialog

**`src/components/admin/VehicleDialog.tsx`**
| Regel | Huidig | Nieuw | Toelichting |
|-------|--------|-------|-------------|
| 165 | `placeholder="Mercedes"` | `placeholder="bv. Mercedes-Benz"` | Prefix voor duidelijkheid |
| 174 | `placeholder="E-Klasse"` | `placeholder="bv. E-Klasse"` | Prefix voor duidelijkheid |

---

### 5. Contact Pagina

**`src/pages/Contact.tsx`**
| Regel | Huidig | Nieuw |
|-------|--------|-------|
| 79 | `placeholder="uw@email.nl"` | `placeholder="naam@voorbeeld.be"` |

---

## Bestanden die correct zijn

De volgende placeholders zijn passend en worden **niet** gewijzigd:

| Bestand | Placeholder | Reden |
|---------|-------------|-------|
| AdminSettings.tsx | `placeholder="BE0123456789"` | Toont correct BTW-formaat |
| AdminSettings.tsx | `placeholder="info@frades.be"` | FRADES-specifiek |
| AdminSettings.tsx | `placeholder="+32 2 123 45 67"` | Belgisch telefoonnummer |
| booking.json | `placeholder="+32 470 12 34 56"` | Belgisch telefoonnummer |
| Account.tsx | `placeholder="+32 470 12 34 56"` | Belgisch telefoonnummer |
| VehicleDialog.tsx | `placeholder="1-ABC-123"` | Belgisch kentekenformaat |
| VehicleDialog.tsx | `placeholder="Zwart"` | Kleur, geen voorbeeld nodig |

---

## Overzicht Wijzigingen

| Bestand | Aantal wijzigingen |
|---------|-------------------|
| `src/i18n/locales/nl/auth.json` | 3 |
| `src/i18n/locales/en/auth.json` | 2 |
| `src/i18n/locales/fr/auth.json` | 2 |
| `src/i18n/locales/de/auth.json` | 2 |
| `src/i18n/locales/nl/booking.json` | 1 |
| `src/pages/portal/Account.tsx` | 3 |
| `src/components/admin/DriverDialog.tsx` | 2 |
| `src/components/admin/VehicleDialog.tsx` | 2 |
| `src/pages/Contact.tsx` | 1 |
| **Totaal** | **18 wijzigingen** |

## Resultaat

Na implementatie zijn alle placeholder teksten:
- Relevant voor de Belgische FRADES context
- Beschrijvend in plaats van generieke voorbeeldnamen
- Consistent met `.be` domeinen waar van toepassing

