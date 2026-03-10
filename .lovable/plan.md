

## Plan: Rebrand "Frades Rides" → "Frades Mobility"

### Scope
Simple find-and-replace of "Frades Rides" with "Frades Mobility" across all 21 files where it appears. The brand mark "FRADES" and legal entity "Frades BV" remain unchanged.

### Files to Update

**Frontend (9 files)**
1. `index.html` — title, meta author, og:title, og:site_name, twitter:title
2. `src/components/seo/SEOHead.tsx` — og:site_name, og:image:alt
3. `src/lib/structuredData.ts` — LocalBusiness, Organization, WebSite names
4. `src/components/layout/Header.tsx` — logo alt text
5. `src/components/layout/Footer.tsx` — logo alt text, copyright line
6. `src/components/business/BusinessSidebar.tsx` — logo alt text
7. `src/pages/Auth.tsx` — copyright text
8. `src/pages/ManageRide.tsx` — thank you message
9. `src/pages/business/BusinessLanding.tsx` — SEOHead title

**SEO Locale Files (4 files)**
10. `src/i18n/locales/en/seo.json`
11. `src/i18n/locales/nl/seo.json`
12. `src/i18n/locales/fr/seo.json`
13. `src/i18n/locales/de/seo.json`

**Capacitor (3 files)**
14. `capacitor.config.ts` — appName → "Frades Mobility"
15. `capacitor.customer.config.ts` — appName → "Frades Mobility"
16. `capacitor.driver.config.ts` — appName → "Frades Mobility Chauffeur"

**Edge Functions (4 files)**
17. `supabase/functions/send-contact-form/index.ts` — from name
18. `supabase/functions/send-customer-email/index.ts` — all email signatures & subject lines
19. `supabase/functions/send-overdue-reminders/index.ts` — from name, signature
20. `supabase/functions/invite-business-rider/index.ts` — from name, signature

**No change needed:**
- `src/hooks/useDriverLeaderboard.ts` — comment "Frades rides" refers to ride objects, not branding (leave as-is)

### Approach
Straightforward text replacement: `Frades Rides` → `Frades Mobility` in all user-facing strings. No structural or layout changes required.

