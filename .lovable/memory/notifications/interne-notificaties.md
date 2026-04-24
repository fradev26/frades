---
name: Interne Notificaties
description: Interne boekingsnotificaties gaan naar taxi@frades.be (was ritten@frades.be), ontkoppeld van klantbevestiging
type: feature
---
Interne boekingsnotificaties worden afgeleverd op `taxi@frades.be` (sinds april 2026; voorheen `ritten@frades.be`). Ze worden technisch ontkoppeld van de klantbevestiging verstuurd vanuit `supabase/functions/send-customer-email/index.ts` om betrouwbaarheid te garanderen. Tijdzone: Europe/Brussels.
