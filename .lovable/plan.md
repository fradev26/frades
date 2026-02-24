

# Volledige site-audit en App Store voorbereiding

## Gevonden problemen

### 1. KRITIEK: Tabs overflow op mobiel (nog niet opgelost)

Het kernprobleem is dat `TabsList` nog steeds `inline-flex` gebruikt. Dit maakt het element "shrink-to-fit", waardoor het uitpuilt als de inhoud (triggers met `whitespace-nowrap`) breder is dan de container. De eerdere fix (`overflow-hidden max-w-full` op TabsList en `min-w-0 overflow-hidden text-ellipsis` op TabsTrigger) helpt niet zolang `inline-flex` actief is.

**Oplossing**: Verander `inline-flex` naar `flex` in de TabsList base styles. Hierdoor neemt de TabsList de volledige breedte van zijn parent in, en worden de triggers gedwongen om binnen die ruimte te passen. Gecombineerd met de bestaande `overflow-hidden` en `text-ellipsis` op triggers lost dit het probleem definitief op.

Betreft **alle** TabsList-gebruik in de app:
- Homepage (FradeX/Book tabs)
- Activity pagina (Planned/Past tabs)
- Preferences pagina (Locations/Music tabs)
- Driver Earnings (Today/Week/Month tabs)
- Driver Day Planning (Upcoming/Completed tabs)
- Admin Pricing (12 tabs)
- Business Bookings/Preferences

---

### 2. KRITIEK: Safe-area padding ontbreekt (iOS notch/home indicator)

De klasse `pb-safe` wordt op 4 plaatsen in de code gebruikt, maar is **nergens gedefinieerd** -- niet in Tailwind, niet in CSS. Dit betekent dat op iPhones met notch/dynamic island en home indicator bar:
- De bottom nav wordt afgedekt door de home indicator
- Chat invoervelden worden afgedekt
- Content verschijnt achter de notch bovenaan

Het CSS-bestand definieert `.safe-area-bottom` maar dat wordt nergens gebruikt.

**Oplossing**:
- Voeg `viewport-fit=cover` toe aan de viewport meta tag in `index.html`
- Definieer `pb-safe` en `pt-safe` als Tailwind utilities in `index.css`
- Zorg ervoor dat de DriverBottomNav (`safe-area-pb` klasse) ook de juiste klasse gebruikt

---

### 3. BELANGRIJK: Capacitor-configuratie ontbreekt status bar en splash screen

Voor een App Store/Play Store launch mist de Capacitor configuratie:
- Status bar stijl (lichte/donkere content)
- Splash screen configuratie
- Server URL moet verwijderd worden voor productie (nu wijst het naar de dev sandbox)

**Oplossing**: Productie-gereed maken van `capacitor.customer.config.ts` en `capacitor.driver.config.ts` met juiste instellingen, en een opmerking dat de server URL verwijderd moet worden voor productie-builds.

---

### 4. MEDIUM: Footer overlapt met bottom navigation op mobiel

Op de homepage en andere paginas met guest bottom nav (`pb-24 md:pb-16` op services section, `pb-20 md:pb-0` op Footer) is de spacing niet consistent. De Footer heeft `className="pb-20 md:pb-0"` maar dit is een prop die als `className` wordt doorgegeven aan de component -- het wordt correct verwerkt via `React.forwardRef`.

Geen actie nodig hier, dit werkt correct.

---

### 5. MEDIUM: Horizontale overflow op hele pagina mogelijk

Er is geen globale `overflow-x: hidden` op de `body` of root element. Als enig element buiten de viewport strekt (bijv. door de tab-overflow bug), kan de gebruiker horizontaal scrollen.

**Oplossing**: Voeg `overflow-x: hidden` toe aan `html` en `body` in `index.css`.

---

## Wijzigingsplan

### Bestand 1: `src/components/ui/tabs.tsx`
- Verander `inline-flex` naar `flex` in TabsList base className
- Dit dwingt alle TabsList-componenten om de volledige breedte van hun parent te gebruiken

### Bestand 2: `index.html`
- Voeg `viewport-fit=cover` toe aan de viewport meta tag voor iOS safe areas

### Bestand 3: `src/index.css`
- Voeg `pb-safe`, `pt-safe` Tailwind utilities toe die `env(safe-area-inset-*)` gebruiken
- Voeg `overflow-x: hidden` toe aan `html` en `body`

### Bestand 4: `src/components/driver/DriverBottomNav.tsx`
- Verander `safe-area-pb` (niet-bestaande klasse) naar `pb-safe` (de nieuwe utility)

### Bestand 5: `capacitor.customer.config.ts`
- Voeg status bar en splash screen plugin-configuratie toe
- Voeg commentaar toe dat server URL voor productie verwijderd moet worden

### Bestand 6: `capacitor.driver.config.ts`
- Zelfde aanpassingen als customer config

