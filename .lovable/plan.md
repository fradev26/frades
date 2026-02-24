

## i18n Vertalingen Controle -- Ontbrekende sleutels toevoegen

### Gevonden problemen

Na een grondige controle van alle 40 vertalingsbestanden (10 namespaces x 4 talen) zijn er **2 categorien ontbrekende vertalingen** gevonden:

---

### 1. FR & DE portal.json -- Ontbrekende betaalmethode-vertalingen

De bestanden `fr/portal.json` en `de/portal.json` missen 11 sleutels die wel aanwezig zijn in EN en NL. Dit zijn de sleutels voor het beheer van betaalmethoden in de Wallet-pagina.

**Ontbrekende sleutels:**
- `paymentMethods`
- `noPaymentMethods`
- `addPaymentMethod`
- `addPaymentMethodDesc`
- `cardDetails`
- `secureStripe`
- `setAsDefault`
- `paymentMethodAdded`
- `paymentMethodDeleted`
- `expires`
- `default`

**Bestanden:**
- `src/i18n/locales/fr/portal.json` -- 11 sleutels toevoegen (Frans)
- `src/i18n/locales/de/portal.json` -- 11 sleutels toevoegen (Duits)

---

### 2. Business sidebar juridische links -- Ontbrekend in alle 4 talen

De `BusinessLayout.tsx` gebruikt `t('sidebar.legal')`, `t('sidebar.terms')`, `t('sidebar.privacy')`, `t('sidebar.cookies')` en `t('sidebar.contact')` met hardcoded Nederlandse fallbacks. Deze sleutels ontbreken in alle 4 business.json bestanden.

**Ontbrekende sleutels (5 per taal):**
- `sidebar.legal` -- "Juridisch" / "Legal" / "Juridique" / "Rechtliches"
- `sidebar.terms` -- Algemene voorwaarden
- `sidebar.privacy` -- Privacybeleid
- `sidebar.cookies` -- Cookiebeleid
- `sidebar.contact` -- Contact

**Bestanden:**
- `src/i18n/locales/nl/business.json` -- 5 sleutels toevoegen
- `src/i18n/locales/en/business.json` -- 5 sleutels toevoegen
- `src/i18n/locales/fr/business.json` -- 5 sleutels toevoegen
- `src/i18n/locales/de/business.json` -- 5 sleutels toevoegen

---

### Overige namespaces -- Volledig in orde

De volgende namespaces zijn **volledig consistent** over alle 4 talen (NL, EN, FR, DE):
- common.json (106 regels, identieke structuur)
- home.json (42 sleutels)
- booking.json (140 sleutels)
- auth.json (69 sleutels)
- services.json (147 regels, inclusief arrays)
- seo.json (180 regels, inclusief arrays)
- driver.json (106 sleutels)
- navigation.json (alle sleutels inclusief booking.contactDetails)

---

### Totaal wijzigingen

| Bestand | Toe te voegen |
|---|---|
| `fr/portal.json` | 11 betaalmethode-sleutels |
| `de/portal.json` | 11 betaalmethode-sleutels |
| `nl/business.json` | 5 sidebar juridische sleutels |
| `en/business.json` | 5 sidebar juridische sleutels |
| `fr/business.json` | 5 sidebar juridische sleutels |
| `de/business.json` | 5 sidebar juridische sleutels |

**Totaal: 42 nieuwe vertaalsleutels over 6 bestanden**

