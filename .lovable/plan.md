

## Plan: Rebrand to "Frades Rides"

### Summary
There are no occurrences of "FRADES BUSINESS RIDES" in the codebase. The current branding uses "FRADES" as the brand name throughout. This plan updates the product/service name to **"Frades Rides"** where appropriate, while keeping **FRADES** as the logo/brand mark.

### Branding Rules
- **Logo / brand mark**: `FRADES` (unchanged — matches the logo image)
- **Product/service name**: `Frades Rides` (new — replaces generic "FRADES" in titles/copy)
- **Legal entity**: `Frades BV` (unchanged)

### Files to Update

**1. `index.html`** — Browser title & meta tags
- `<title>` → "Frades Rides — Your ride, done right"
- `og:title`, `twitter:title` → "Frades Rides — Your ride, done right"
- `og:site_name` → "Frades Rides"
- `meta author` → "Frades Rides"

**2. SEO locale files** (4 files: en, nl, fr, de `seo.json`)
- Home title: "FRADES — ..." → "Frades Rides — ..."
- All page titles: "... — FRADES" → "... — Frades Rides"
- Update descriptions/copy where "FRADES" reads as a product name (e.g. "Book with Frades Rides", "About Frades Rides")
- Keep "FRADES" only where it refers to the brand/team identity in body copy (e.g. "the FRADES family", "FRADES chauffeurs")

**3. `src/components/seo/SEOHead.tsx`**
- `og:site_name` → "Frades Rides"
- `og:image:alt` → "Frades Rides — Professional chauffeur service in Belgium"

**4. `src/lib/structuredData.ts`**
- `name: "FRADES"` → `name: "Frades Rides"` in LocalBusiness schema
- Update description references

**5. `src/pages/business/BusinessLanding.tsx`**
- SEOHead title: "FRADES Business – ..." → "Frades Rides Business – ..."

**6. Capacitor configs** (`capacitor.config.ts`, `capacitor.customer.config.ts`, `capacitor.driver.config.ts`)
- `appName`: update to "Frades Rides" / "Frades Rides Chauffeur"

**7. `src/components/layout/Footer.tsx`**
- Alt text: "FRADES - Your ride, done right." → "Frades Rides — Your ride, done right."

**8. `src/components/layout/Header.tsx`**
- Logo alt: "FRADES" → "Frades Rides"

**9. Edge function email templates** (`send-contact-form`, `send-customer-email`, `send-overdue-reminders`, `invite-business-rider`)
- Email `from` name: "FRADES" → "Frades Rides"
- Email header text/subject lines: update to "Frades Rides"

**10. Navigation locale files** — No changes needed (nav labels use generic terms like "Book a Ride", "Services")

### What stays unchanged
- Logo image files (they display "FRADES" graphically — unchanged)
- Internal variable names like `fradesLogo`, `fradesRevenue` (code-level, not user-facing)
- Legal entity name "Frades BV" in Terms/Privacy/Cookies pages
- Domain references (`frades.be`, `frades.lovable.app`)
- The project title rename in Lovable itself needs to be done manually via Settings

