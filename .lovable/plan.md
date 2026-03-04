

# Kritische Analyse: FRADES Platform

## Scoreoverzicht per componentgroep

| Component | Score | Status |
|-----------|-------|--------|
| Booking Wizard | 6/10 | Functioneel maar fragiel |
| Auth & ProtectedRoute | 7/10 | Solide basis, logica-gap |
| Header / Navigation | 7/10 | Goed responsief, edge cases |
| MobileBottomNav | 6/10 | Complex, overlap-problemen |
| PromoBanner | 4/10 | Z-index/overlap conflict |
| Admin Dashboard | 8/10 | Goed opgebouwd |
| VehicleTimelineView | 7/10 | Visueel correct, conflict-detectie |
| Driver App (Chauffeur) | 7/10 | Stabiel, goede UX |
| Edge Functions (backend) | 6/10 | Kritieke architectuurproblemen |
| Footer | 8/10 | Correct, responsive |
| i18n / Vertalingen | 7/10 | Dekkend, minor gaps |
| Prijsberekening | 7/10 | Complex maar consistent |
| Database/RLS | 8/10 | Goed beveiligd |

---

## Gevonden problemen en oorzaken

### 1. KRITIEK: `window.__stripeConfirmPayment` anti-pattern (BookingWizard.tsx)
**Score-impact**: -3 op Booking Wizard

De Stripe-betaalbevestiging wordt doorgegeven via `(window as any).__stripeConfirmPayment`. Dit is:
- Niet-React-idiomatisch en onbetrouwbaar (race conditions)
- Kan `undefined` zijn als het Stripe Elements nog niet geladen is
- Geen cleanup bij unmount → geheugenlek

**Oorzaak**: De `StripePaymentContent` zit in een `Elements` wrapper die pas gecreëerd wordt wanneer `clientSecret` beschikbaar is. De parent (`BookingWizardContent`) heeft geen directe ref-toegang.

**Oplossing**: Gebruik een React ref of callback-pattern. Verplaats de "Bevestigen"-knop naar binnen de `Elements` wrapper zodat `useStripe()`/`useElements()` direct toegankelijk zijn zonder window-globals.

### 2. KRITIEK: PromoBanner overlapt MobileBottomNav
**Score-impact**: -4 op PromoBanner

Op mobiel staat de PromoBanner op `bottom-16` met `z-50`, de MobileBottomNav ook op `z-50`. De banner overlapt de navigatie en maakt de "Book" / "FAQ" / "Login" tabs moeilijk klikbaar.

**Oorzaak**: Beide componenten gebruiken `fixed` positioning en dezelfde z-index laag. `bottom-16` is te dicht bij de nav-balk.

**Oplossing**: Verhoog `bottom` waarde van PromoBanner naar `bottom-20` op mobiel, of verlaag z-index naar `z-40`, en voeg `pb-safe` toe voor iOS.

### 3. HOOG: ProtectedRoute business_rider logica-fout
**Score-impact**: -2 op Auth

In `ProtectedRoute.tsx` regel 44-46:
```
case "business_rider":
  hasAccess = (isCustomer && isBusinessAccount) || isAdmin;
```
Dit sluit `isBusinessRider` gebruikers uit van routes met `requiredRole="business_rider"` (zoals `/business/invoices`, `/business/profile`, `/business/team`). Terwijl in `App.tsx` deze routes juist `business_rider` als role gebruiken.

**Oorzaak**: De mapping is omgekeerd — `business_rider` zou juist riders moeten toelaten, maar laat alleen owners toe. De `business` case laat wel riders toe.

**Oplossing**: Swap de logica zodat `business_rider` = riders + owners, en `business` = alleen owners (managers).

### 4. HOOG: Rate limiting in edge functions is per-instance, niet persistent
**Score-impact**: -2 op Edge Functions

`create-direct-ride` gebruikt een in-memory `Map` voor rate limiting. Deno edge functions worden elke ~5 minuten gerecycled, waardoor de limiet effectief niet werkt.

**Oorzaak**: Serverless architectuur — geen gedeeld geheugen tussen instanties.

**Oplossing**: Gebruik een database-tabel of Redis-achtige opslag voor rate limiting, of vertrouw op Supabase's ingebouwde rate limiting.

### 5. MEDIUM: Dubbele profile-fetch in Header + MobileBottomNav
**Score-impact**: -1 op navigatie

Zowel `Header.tsx` als `MobileBottomNav.tsx` doen een aparte `supabase.from("profiles").select("full_name")` query. Op mobiel zijn beide componenten actief (Header is hidden via CSS maar mount wel).

**Oorzaak**: Geen gedeelde state voor gebruikersprofiel buiten de auth-context.

**Oplossing**: Voeg `full_name` toe aan de `AuthContext` zodat het eenmalig opgehaald wordt.

### 6. MEDIUM: Booking wizard reset niet bij navigatie
Wanneer een gebruiker halverwege stap 2 navigeert en terugkomt, blijft de state hangen. Er is geen cleanup via `useEffect` return of route-change listener.

**Oorzaak**: `BookingProvider` leeft in de component-tree van `BookingWizard` en wordt opnieuw gecreëerd bij remount. Maar in `MobileBottomNav` wordt `BookingWizard` persistent gerenderd (geen unmount bij tab-switch).

**Oplossing**: Reset booking state bij tab-switch naar "book" in MobileBottomNav, of gebruik `resetBooking()` bij initialisatie.

### 7. MEDIUM: VehicleTimelineView conflict-detectie offset
In `detectConflicts` (regel 37):
```
if ((sorted[j].startMinutes - sorted[j].travelMinutes) < endA)
```
Dit trekt travelMinutes af van startMinutes, maar `startMinutes` is al de pickup-time (niet inclusief positionering). De berekening is inconsistent met `sync_calendar_entry` die start_ts = pickup_time - travel_min gebruikt.

**Oorzaak**: Mismatch tussen frontend-berekening en database-trigger logica.

**Oplossing**: Laat de timeline dezelfde logica gebruiken als de trigger: blockStart = startMinutes - travelMinutes.

### 8. LAAG: Footer copyright jaar hardcoded
`© 2026 FRADES` is hardcoded. Niet toekomstbestendig.

### 9. LAAG: Tailwind CDN warning in console
Er is een `cdn.tailwindcss.com` warning. Dit komt waarschijnlijk van een extern script of de preview-omgeving. Geen productie-impact als PostCSS correct is geconfigureerd.

---

## Plan voor oplossing

### Fase 1 — Kritieke fixes (directe impact op gebruikers)
1. **PromoBanner overlap fixen** — Verhoog `bottom` waarde, verlaag z-index
2. **Stripe window-global vervangen** — Refactor naar ref-based of in-component bevestiging
3. **ProtectedRoute business_rider fixen** — Correcte roltoegang voor business riders

### Fase 2 — Architectuurverbeteringen
4. **Profile data centraliseren in AuthContext** — Elimineer dubbele queries
5. **Rate limiting persistent maken** — Database-backed rate limiting
6. **Timeline conflict-detectie synchroniseren** met `sync_calendar_entry` trigger logica

### Fase 3 — Polish
7. **BookingWizard state cleanup** bij MobileBottomNav tab-switch
8. **Copyright jaar dynamisch** maken
9. **Console warnings** opruimen

