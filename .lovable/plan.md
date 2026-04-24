

## Interne boekingsnotificaties verleggen naar `taxi@frades.be`

### Bevinding
`ritten@frades.be` komt enkel voor in `supabase/functions/send-customer-email/index.ts` (5 plekken in het "INTERNAL NOTIFICATION" blok rond regels 669–702). Dit zijn de interne boekingsnotificaties die parallel met de klantbevestiging worden verstuurd.

### Wijziging
In `supabase/functions/send-customer-email/index.ts`:
- Vervang alle 5 voorkomens van `"ritten@frades.be"` door `"taxi@frades.be"`:
  - `to: ["ritten@frades.be"]` → `to: ["taxi@frades.be"]`
  - 3× `recipient_email: "ritten@frades.be"` (in `email_logs` insert/update calls) → `"taxi@frades.be"`
  - 1× `console.log("Internal notification sent to ritten@frades.be:", ...)` → `"taxi@frades.be"`

### Niet aangeraakt
- Geheugen-rule `mem://notifications/interne-notificaties` blijft technisch waar; de bestemming wordt enkel het algemene support-adres in plaats van het dedicated ritten-adres. Na uitvoering update ik de memory-file zodat toekomstige sessies dit weten.
- Geen andere bestanden gebruiken `ritten@frades.be` (geverifieerd met ripgrep over `src/` en `supabase/functions/`).

### Resultaat
Alle interne notificaties bij nieuwe boekingen (booking_confirmation flow) worden voortaan afgeleverd op `taxi@frades.be`. De edge function wordt automatisch opnieuw uitgerold na de wijziging.

