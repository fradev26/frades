

## Plan: Google Review prompt na rit-beoordeling

### Wat wordt gebouwd
Na het geven van een interne beoordeling (4+ sterren) wordt de klant uitgenodigd om ook een Google Review te schrijven. Bij lagere scores wordt alleen bedankt (geen Google Review prompt — voorkomt negatieve reviews).

### Google Review URL
`https://g.page/r/CSxfshTVSXXFECA/review`

### Wijzigingen

#### 1. `src/pages/RatePage.tsx` — Success state aanpassen
Na succesvolle interne beoordeling met **4 of 5 sterren**: toon een extra Google Review CTA-knop die opent in nieuw tabblad. Bij 1-3 sterren: alleen bedanktekst (huidige gedrag).

#### 2. `src/components/ratings/RatingDialog.tsx` — Zelfde logica in dialog
Na succesvolle submit met 4+ sterren: toon Google Review knop in de success state. Auto-close timer verlengen naar 5 seconden zodat klant de knop kan zien.

#### 3. `supabase/functions/send-customer-email/index.ts` — Rating request email
In de `rating_request` email template: voeg een secundaire CTA toe onder de "Beoordeel Uw Rit" knop met tekst "Of deel uw ervaring op Google" die linkt naar de Google Review URL.

#### 4. `supabase/functions/send-customer-email/index.ts` — Ride completed email
In de `ride_completed` email template: voeg onderaan een subtiele Google Review link toe.

### Bestanden
1. `src/pages/RatePage.tsx` — Google Review CTA in success state (4+ sterren)
2. `src/components/ratings/RatingDialog.tsx` — Google Review CTA in dialog success state
3. `supabase/functions/send-customer-email/index.ts` — Google Review links in email templates

